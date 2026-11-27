const AudioCtx = window.AudioContext || window.webkitAudioContext;
const ctx = new AudioCtx();

const selectInst = document.getElementById("instrumento");
const btnRecarregar = document.getElementById("btnRecarregar");
const status = document.getElementById("status");
let ultimaAtivacao = 0;

const notasPadrao = [
    {tecla: "a", nota: "C4"},
    {tecla: "w", nota: "Db4"},
    {tecla: "s", nota: "D4"},
    {tecla: "e", nota: "Eb4"},
    {tecla: "d", nota: "E4"},
    {tecla: "f", nota: "F4"},
    {tecla: "t", nota: "Gb4"},
    {tecla: "g", nota: "G4"},
    {tecla: "y", nota: "Ab4"},
    {tecla: "h", nota: "A4"},
    {tecla: "u", nota: "Bb4"},
    {tecla: "j", nota: "B4"},
    {tecla: "k", nota: "C5"},
];

// tecla -> { nota, fonte }
let mapaAtivo = new Map();
let teclaFole = null;
let folePressionado = false;
const teclasPressionadas = new Set();
const geracoesNotas = new Map();
// `${fonte}/${nota}` -> AudioBuffer
const bufferCache = new Map();
const loadingCache = new Map();
// tecla -> AudioBufferSourceNode
const activeSources = new Map();

function getUrl(fonte, nota) {
    return `/sounds/${encodeURIComponent(fonte)}/${encodeURIComponent(nota)}.mp3`;
}

async function carregarBuffer(fonte, nota) {
    const chave = `${fonte}/${nota}`;
    if (bufferCache.has(chave)) {
        return bufferCache.get(chave);
    }

    if (loadingCache.has(chave)) {
        return loadingCache.get(chave);
    }

    const promessa = fetch(getUrl(fonte, nota))
        .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.arrayBuffer();
        })
        .then((arr) => ctx.decodeAudioData(arr))
        .then((decoded) => {
            bufferCache.set(chave, decoded);
            loadingCache.delete(chave);
            return decoded;
        })
        .catch((erro) => {
            loadingCache.delete(chave);
            throw new Error(`Não foi possível carregar ${chave}: ${erro.message}`);
        });

    loadingCache.set(chave, promessa);
    return promessa;
}

function aplicarInstrumentoPadrao(fonte) {
    return notasPadrao.map((item) => ({...item, fonte}));
}

async function carregarInstrumentoPersonalizado(nomeArquivo) {
    const modulo = await import(
        `/custom-instruments/${encodeURIComponent(nomeArquivo)}?t=${Date.now()}`
        );
    if (modulo.instrumento !== undefined) {
        const {fonte, teclas, fole} = modulo.instrumento;

        if (typeof fonte !== "string" || !fonte || !teclas || typeof teclas !== "object" || Array.isArray(teclas)) {
            throw new Error("Informe fonte e teclas no objeto instrumento.");
        }

        const lista = Object.entries(teclas).map(([tecla, valor]) =>
            typeof valor === "string"
                ? {tecla, nota: valor, fonte}
                : {
                    tecla,
                    nota: valor?.nota,
                    abrindo: valor?.abrindo,
                    fechando: valor?.fechando,
                    fonte: valor?.fonte ?? fonte
                }
        );
        return {lista, fole};
    }

    if (!Array.isArray(modulo.notasInstrumento)) {
        throw new Error("Exporte instrumento ou o array notasInstrumento.");
    }

    const lista = modulo.notasInstrumento.map((item) => ({
        ...item, fonte: item?.fonte ?? "acoustic_grand_piano-mp3"
    }));
    return {lista};
}

async function ativarSelecaoAtual() {
    const ativacao = ++ultimaAtivacao;
    const valor = selectInst.value;
    status.textContent = "Carregando instrumento...";
    try {
        const config = valor.startsWith("custom:")
            ? await carregarInstrumentoPersonalizado(valor.slice("custom:".length))
            : {lista: aplicarInstrumentoPadrao(valor.slice("std:".length))};
        const {lista, fole} = config;

        if (fole !== undefined && (typeof fole !== "string" || [...fole].length !== 1)) {
            throw new Error("O fole deve ser uma tecla de um caractere.");
        }

        const novoFole = fole?.toLowerCase() ?? null;
        const novoMapa = new Map();

        for (const item of lista) {
            const usaFole = item.abrindo !== undefined || item.fechando !== undefined;
            if (typeof item.tecla !== "string" || [...item.tecla].length !== 1 ||
                typeof item.fonte !== "string" || !item.fonte ||
                (usaFole
                    ? !novoFole || typeof item.abrindo !== "string" || !item.abrindo ||
                    typeof item.fechando !== "string" || !item.fechando
                    : typeof item.nota !== "string" || !item.nota)) {
                throw new Error("Cada tecla deve ter uma fonte e uma nota válida, ou notas abrindo e fechando com um fole configurado.");
            }

            const tecla = item.tecla.toLowerCase();
            if (novoMapa.has(tecla)) {
                throw new Error(`Tecla duplicada: ${tecla}`);
            }

            if (tecla === novoFole) {
                throw new Error("A tecla do fole não pode ser usada como nota.");
            }

            novoMapa.set(tecla, {
                nota: item.nota,
                abrindo: item.abrindo,
                fechando: item.fechando,
                fonte: item.fonte
            });
        }

        if (!novoMapa.size) {
            throw new Error("O instrumento não possui notas.");
        }

        await Promise.all([...novoMapa.values()].flatMap(({fonte, nota, abrindo, fechando}) =>
            (nota ? [nota] : [abrindo, fechando]).map((nome) => carregarBuffer(fonte, nome))
        ));

        if (ativacao !== ultimaAtivacao) {
            return;
        }

        for (const tecla of activeSources.keys()) {
            pararNota(tecla);
        }
        teclasPressionadas.clear();
        teclaFole = novoFole;
        folePressionado = false;
        mapaAtivo = novoMapa;
        status.textContent = `Instrumento pronto: ${selectInst.selectedOptions[0].textContent}`;
    } catch (erro) {
        if (ativacao !== ultimaAtivacao) {
            return;
        }

        for (const tecla of activeSources.keys()) {
            pararNota(tecla);
        }

        teclasPressionadas.clear();
        teclaFole = null;
        folePressionado = false;
        mapaAtivo = new Map();
        status.textContent = `Erro: ${erro.message}`;
        console.error(erro);
    }
}

async function popularListaCustom() {
    const selecaoAnterior = selectInst.value;
    [...selectInst.options].forEach((opt) => {
        if (opt.value.startsWith("custom:")) opt.remove();
    });

    const res = await fetch("/custom-instruments");
    if (!res.ok) {
        throw new Error(`Não foi possível listar instrumentos: HTTP ${res.status}`);
    }
    const arquivos = await res.json();

    for (const arq of arquivos) {
        const opt = document.createElement("option");
        opt.value = `custom:${arq}`;
        opt.textContent = `[Custom] ${arq.replace(/\.js$/i, "")}`;
        selectInst.appendChild(opt);
    }
    if ([...selectInst.options].some((opt) => opt.value === selecaoAnterior)) {
        selectInst.value = selecaoAnterior;
    }
}

async function dispararNota(tecla) {
    const entrada = mapaAtivo.get(tecla);
    if (!entrada) {
        return;
    }
    const geracao = (geracoesNotas.get(tecla) || 0) + 1;
    geracoesNotas.set(tecla, geracao);
    const nota = entrada.nota || (folePressionado ? entrada.fechando : entrada.abrindo);

    if (ctx.state === "suspended") {
        await ctx.resume();
    }

    const chave = `${entrada.fonte}/${nota}`;
    let buffer = bufferCache.get(chave);
    if (!buffer) {
        try {
            buffer = await carregarBuffer(entrada.fonte, nota);
        } catch (erro) {
            status.textContent = `Erro: ${erro.message}`;
            console.error(erro);
            return;
        }
        if (geracoesNotas.get(tecla) !== geracao || !teclasPressionadas.has(tecla)) {
            return;
        }
    }

    const anterior = activeSources.get(tecla);
    if (anterior) {
        try {
            anterior.stop();
        } catch {
        }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start(0);

    activeSources.set(tecla, src);
    src.onended = () => {
        if (activeSources.get(tecla) === src) {
            activeSources.delete(tecla);
        }
    };
}

function pararNota(tecla) {
    geracoesNotas.set(tecla, (geracoesNotas.get(tecla) || 0) + 1);
    const src = activeSources.get(tecla);
    if (src) {
        try {
            src.stop();
        } catch {
        }
        activeSources.delete(tecla);
    }
}

selectInst.addEventListener("change", () => {
    ativarSelecaoAtual();
});

btnRecarregar.addEventListener("click", async () => {
    try {
        await popularListaCustom();
        await ativarSelecaoAtual();
    } catch (erro) {
        status.textContent = `Erro: ${erro.message}`;
        console.error(erro);
    }
});

window.addEventListener("keydown", (e) => {
    if (e.repeat) {
        return;
    }
    const tecla = e.key.toLowerCase();
    if (tecla === teclaFole) {
        if (!folePressionado) {
            folePressionado = true;
            for (const pressionada of teclasPressionadas) {
                if (mapaAtivo.get(pressionada)?.abrindo) {
                    dispararNota(pressionada);
                }
            }
        }
        return;
    }
    if (mapaAtivo.has(tecla)) {
        teclasPressionadas.add(tecla);
        dispararNota(tecla);
    }
});

window.addEventListener("keyup", (e) => {
    const tecla = e.key.toLowerCase();
    if (tecla === teclaFole) {
        folePressionado = false;
        for (const pressionada of teclasPressionadas) {
            if (mapaAtivo.get(pressionada)?.abrindo) {
                dispararNota(pressionada);
            }
        }
    } else if (teclasPressionadas.delete(tecla)) {
        pararNota(tecla);
    }
});

window.addEventListener("blur", () => {
    for (const tecla of teclasPressionadas) {
        pararNota(tecla);
    }
    teclasPressionadas.clear();
    folePressionado = false;
});

(async () => {
    try {
        await popularListaCustom();
        await ativarSelecaoAtual();
    } catch (erro) {
        status.textContent = `Erro: ${erro.message}`;
        console.error(erro);
    }
})();
