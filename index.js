const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const JSON_DIR = path.join(__dirname, 'json');
const DOWNLOAD_DIR = path.join(__dirname, 'download');


function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
}


function downloadFile(url, destPath) {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https : http;

        const file = fs.createWriteStream(destPath);
        protocol.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(`Ошибка загрузки ${url}. Код: ${response.statusCode}`);
                return;
            }

            response.pipe(file);

            file.on('finish', () => {
                file.close(resolve);
            });
        }).on('error', (err) => {
            fs.unlink(destPath, () => reject(err.message));
        });
    });
}


function getFileNameFromUrl(url) {
    return path.basename(new URL(url).pathname);
}

async function processJsonFile(jsonPath) {
    const jsonFileName = path.basename(jsonPath, '.json');
    const outputDir = path.join(DOWNLOAD_DIR, jsonFileName);
    ensureDir(outputDir);

    const rawData = fs.readFileSync(jsonPath, 'utf-8');
    const data = JSON.parse(rawData);
    const reviews = data.reviews || [];

    for (const item of reviews) {
        const files = [
            ...(item.photo || []),
            ...(item.video || [])
        ];

        for (const url of files) {
            try {
                const fileName = getFileNameFromUrl(url);
                const destPath = path.join(outputDir, fileName);

                console.log(`Скачивание: ${url}`);
                await downloadFile(url, destPath);
                console.log(`✔ Сохранено: ${destPath}`);
            } catch (err) {
                console.error(`Ошибка: ${err}`);
            }
        }
    }
}

async function main() {
    ensureDir(DOWNLOAD_DIR);

    const files = fs.readdirSync(JSON_DIR)
        .filter(file => file.endsWith('.json'));

    for (const file of files) {
        const fullPath = path.join(JSON_DIR, file);
        console.log(`\nОбработка файла: ${file}`);
        await processJsonFile(fullPath);
    }

    console.log('\nГотово!');
}

main();
