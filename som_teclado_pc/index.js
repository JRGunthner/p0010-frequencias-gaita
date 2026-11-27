import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {exec} from "node:child_process";

const PORT = 3000;
const publicDir = path.resolve("public");
const soundsDir = path.resolve("sounds");

function enviarArquivo(res, filePath, contentType) {
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404, {"Content-Type": "text/plain; charset=utf-8"});
            res.end("Arquivo não encontrado");
            return;
        }
        res.writeHead(200, {"Content-Type": contentType});
        res.end(data);
    });
}

const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);

    if (urlPath === "/" || urlPath === "/index.html") {
        enviarArquivo(res, path.join(publicDir, "index.html"), "text/html; charset=utf-8");
        return;
    }

    if (urlPath === "/app.js") {
        enviarArquivo(res, path.join(publicDir, "app.js"), "application/javascript; charset=utf-8");
        return;
    }

    if (urlPath === "/styles.css") {
        enviarArquivo(res, path.join(publicDir, "styles.css"), "text/css; charset=utf-8");
        return;
    }

    if (urlPath.startsWith("/sounds/")) {
        const relPath = urlPath.replace(/^\/sounds\//, "");
        const resolvedPath = path.resolve(soundsDir, relPath);

        // Garante que o acesso fique restrito à pasta sounds
        if (!resolvedPath.startsWith(soundsDir + path.sep)) {
            res.writeHead(403, {"Content-Type": "text/plain; charset=utf-8"});
            res.end("Acesso negado");
            return;
        }

        const contentType = resolvedPath.endsWith(".mp3")
            ? "audio/mpeg"
            : "application/octet-stream";
        enviarArquivo(res, resolvedPath, contentType);
        return;
    }

    if (urlPath === "/sound-sources") {
        fs.readdir(soundsDir, {withFileTypes: true}, (err, entries) => {
            if (err) {
                console.error("Erro ao listar fontes de som:", err);
                res.writeHead(500, {"Content-Type": "text/plain; charset=utf-8"});
                res.end("Erro ao listar fontes de som");
                return;
            }
            const fontes = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
            res.writeHead(200, {"Content-Type": "application/json; charset=utf-8"});
            res.end(JSON.stringify(fontes));
        });
        return;
    }

    if (urlPath === "/custom-instruments") {
        const customDir = path.resolve("instrumentos");
        fs.readdir(customDir, (err, files) => {
            if (err) {
                console.error("Erro ao listar instrumentos personalizados:", err);
                res.writeHead(500, {"Content-Type": "text/plain; charset=utf-8"});
                res.end("Erro ao listar instrumentos personalizados");
                return;
            }
            const lista = files.filter((f) => f.endsWith(".js"));
            res.writeHead(200, {"Content-Type": "application/json; charset=utf-8"});
            res.end(JSON.stringify(lista));
        });
        return;
    }

    if (urlPath.startsWith("/custom-instruments/")) {
        const customDir = path.resolve("instrumentos");
        const relPath = urlPath.replace(/^\/custom-instruments\//, "");
        const resolvedPath = path.resolve(customDir, relPath);

        if (!resolvedPath.startsWith(customDir + path.sep)) {
            res.writeHead(403, {"Content-Type": "text/plain; charset=utf-8"});
            res.end("Acesso negado");
            return;
        }

        enviarArquivo(res, resolvedPath, "application/javascript; charset=utf-8");
        return;
    }

    res.writeHead(404, {"Content-Type": "text/plain; charset=utf-8"});
    res.end("Rota não encontrada");
});

server.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`Servidor rodando em ${url}`);
    console.log("Pressione Ctrl+C no terminal para encerrar o servidor.");
    exec(`start "" "${url}"`);
});
