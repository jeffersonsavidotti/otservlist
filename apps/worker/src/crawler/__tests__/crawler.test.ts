import { isPrivateOrReservedIP } from '../security';
import { parseOTServPayload } from '../otservParser';

console.log('=== Executando Testes Unitários de Segurança e Parsers ===');

// 1. Testes de Anti-SSRF
const ssrfTests = [
  { ip: '127.0.0.1', expectedForbidden: true, name: 'Loopback IPv4' },
  { ip: '::1', expectedForbidden: true, name: 'Loopback IPv6' },
  { ip: '10.0.0.1', expectedForbidden: true, name: 'RFC 1918 (10.x)' },
  { ip: '172.16.50.1', expectedForbidden: true, name: 'RFC 1918 (172.16.x)' },
  { ip: '192.168.0.1', expectedForbidden: true, name: 'RFC 1918 (192.168.x)' },
  { ip: '169.254.169.254', expectedForbidden: true, name: 'AWS Cloud Metadata / Link-Local' },
  { ip: '177.54.144.10', expectedForbidden: false, name: 'IP Público Válido (Brasil)' },
  { ip: '8.8.8.8', expectedForbidden: false, name: 'IP Público Válido (Google DNS)' },
];

let failed = 0;
for (const test of ssrfTests) {
  const result = isPrivateOrReservedIP(test.ip);
  if (result !== test.expectedForbidden) {
    console.error(`❌ FALHA em ${test.name}: esperado ${test.expectedForbidden}, recebido ${result}`);
    failed++;
  } else {
    console.log(`✅ PASSOU: ${test.name} (${test.ip})`);
  }
}

// 2. Teste do Parser XML Clássico do OTServ
const xmlFixture = `
<tsqp version="1.0">
  <serverinfo uptime="86400" ip="177.54.144.10" port="7171" location="Brazil" url="https://megatibia.com" server="TFS" version="0.4" client="8.60" name="MegaTibia Retro"/>
  <players online="342" max="1000" peak="500"/>
  <monsters total="4500"/>
  <map name="Real Server" author="TFS" width="1000" height="1000"/>
  <motd>Bem-vindo ao MegaTibia Retro!</motd>
</tsqp>
`;

const parsedXml = parseOTServPayload(xmlFixture);
if (
  parsedXml &&
  parsedXml.serverName === 'MegaTibia Retro' &&
  parsedXml.playersOnline === 342 &&
  parsedXml.clientVersion === '8.60'
) {
  console.log('✅ PASSOU: Parser XML Clássico OTServ');
} else {
  console.error('❌ FALHA no Parser XML Clássico:', parsedXml);
  failed++;
}

// 3. Teste do Parser JSON Moderno do OTServ
const jsonFixture = JSON.stringify({
  serverinfo: {
    name: 'Canary OT 13.x',
    ip: 'login.canaryot.com',
    port: 7171,
    client: '13.20',
    uptime: 120000,
  },
  players: {
    online: 285,
    max: 800,
    peak: 400,
  },
  map: {
    name: 'Canary Map',
  },
  motd: 'Servidor Canary Atualizado!',
});

const parsedJson = parseOTServPayload(jsonFixture);
if (
  parsedJson &&
  parsedJson.serverName === 'Canary OT 13.x' &&
  parsedJson.playersOnline === 285 &&
  parsedJson.clientVersion === '13.20'
) {
  console.log('✅ PASSOU: Parser JSON Moderno OTServ');
} else {
  console.error('❌ FALHA no Parser JSON Moderno:', parsedJson);
  failed++;
}

if (failed === 0) {
  console.log('🎉 Todos os testes de unidade passaram com 100% de sucesso!');
  process.exit(0);
} else {
  console.error(`💥 ${failed} teste(s) falharam.`);
  process.exit(1);
}
