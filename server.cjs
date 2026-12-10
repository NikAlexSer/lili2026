'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
function networkRows() {try {return Object.values(os.networkInterfaces()).flat();} catch {return [];}}

function createServer(directory, port) {
  const html = path.join(directory, fs.existsSync(path.join(directory,'quest.html'))?'quest.html':'index.html');
  const privateIPv4 = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
  const urls = () => [...new Set(networkRows().filter(x => x && !x.internal && x.family === 'IPv4' && privateIPv4(x.address)).map(x => `http://${x.address}:${port}/`))];
  return http.createServer((req, res) => {
    const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405,{...headers,Allow:'GET, HEAD'});res.end('Method not allowed');return;}
    let pathname;
    try {pathname = new URL(req.url,'http://localhost').pathname;} catch {res.writeHead(400,headers);res.end();return;}
    if (pathname === '/api/connection') {
      res.writeHead(200,{...headers,'Content-Type':'application/json; charset=utf-8'});
      res.end(req.method === 'HEAD' ? undefined : JSON.stringify({urls:urls()}));return;
    }
    if (pathname === '/favicon.ico') {res.writeHead(204,headers);res.end();return;}
    if (!['/','/index.html','/quest.html'].includes(pathname)) {res.writeHead(404,{...headers,'Content-Type':'text/plain; charset=utf-8'});res.end('Страница не найдена');return;}
    fs.readFile(html,(error,data) => {
      if (error) {res.writeHead(500,headers);res.end('Не найден quest.html или index.html рядом с server.cjs');return;}
      res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8','Content-Length':data.length});
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  });
}
if (require.main === module) {
  const args = process.argv.slice(2), index = args.indexOf('--port');
  const port = Number(index >= 0 ? args[index+1] : process.env.PORT || 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {console.error('Укажи порт от 1 до 65535.');process.exit(1);}
  const server = createServer(__dirname,port);
  server.on('error',error => {
    console.error(error.code === 'EADDRINUSE' ? `Порт ${port} занят. Запусти: node server.cjs --port ${port+1}` : error.message);
    process.exitCode = 1;
  });
  server.listen(port,'0.0.0.0',() => {
    const local = `http://localhost:${port}/`;
    console.log(`\nКвест запущен: ${local}\nПодготовка и печать: ${local}#admin\n`);
    for (const row of networkRows()) {
      if (row && !row.internal && row.family === 'IPv4' && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(row.address)) console.log(`Для телефона в одной Wi-Fi сети: http://${row.address}:${port}/`);
    }
    console.log('\nОставь это окно открытым на время игры. Остановить сервер: Ctrl+C.\n');
    if (args.includes('--open')) {
      const target = local+'#admin';
      const command = process.platform === 'win32' ? ['cmd.exe',['/c','start','',target]] : process.platform === 'darwin' ? ['open',[target]] : ['xdg-open',[target]];
      const child = spawn(command[0],command[1],{stdio:'ignore',windowsHide:true});
      child.on('error',()=>console.log('Открой адрес подготовки в браузере вручную.'));child.unref();
    }
  });
}
module.exports = {createServer};
