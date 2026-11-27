# som_pomodoro

Execute `npm start` e abra `http://localhost:3000`.

## Criar instrumentos personalizados

Copie `instrumentos` para outro arquivo `.js` na mesma
pasta e edite a configuração:

```js
export const instrumento = {
    fonte: "acoustic_grand_piano-mp3",
    teclas: {
        a: "C4",
        s: "D4",
        d: {nota: "E4", fonte: "celesta-mp3"},
    },
};
```

Cada chave em `teclas` é uma tecla do teclado. O valor pode ser o nome da nota,
que usa a fonte padrão, ou um objeto com `nota` e `fonte` para misturar sons.
Use nomes de pastas existentes em `sounds` para as fontes e nomes de arquivos
MP3 sem a extensão para as notas, respeitando maiúsculas e minúsculas.

Clique em **Recarregar** para atualizar a lista e selecione o instrumento pelo
nome do arquivo. O botão também atualiza o instrumento selecionado após edições.
Erros de configuração e áudio aparecem na página. Arquivos antigos que exportam
`notasInstrumento` continuam funcionando.

Na tela, **Fonte do som** permite trocar o timbre sem alterar o mapeamento de
teclas ou o fole. A opção **Original do instrumento** respeita as fontes
configuradas no arquivo, inclusive as fontes individuais das teclas. As demais
opções aplicam a fonte escolhida a todas as notas. Clique em **Recarregar** após
adicionar fontes à pasta `sounds`. Se alguma nota não existir na fonte escolhida,
um erro será exibido na tela.

### Instrumento com fole

`instrumentos` é um exemplo de gaita diatônica em dó.
Para cada botão, configure as notas `abrindo` e `fechando` e escolha a tecla
do `fole`. No exemplo, o apóstrofo (`'`) fecha o fole enquanto estiver
pressionado; solto, o fole abre. Alterar o fole com uma nota pressionada
troca imediatamente o som. A tecla do fole não pode ser usada como nota.
Os nomes das teclas correspondem aos caracteres informados pelo navegador, que
podem variar conforme o layout do teclado.
