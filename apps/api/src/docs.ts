/**
 * Themed Swagger UI page for the Pen to Paper API.
 * Colours follow docs/DESIGN_SYSTEM.md ("Ink, Sepia & Paper"). No emojis; the nib logo is inline SVG.
 */
const SWAGGER_UI_VERSION = "5.36.0";

const NIB = `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><path d="M32 6 L43 27 C43 34 38.5 39 32 42 C25.5 39 21 34 21 27 Z" fill="#1d1c21"/><path d="M32 6 V33" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="29" r="2.8" fill="#fff"/><path d="M14 52 C23 46 38 58 50 51" fill="none" stroke="#f1bcc4" stroke-width="3.2" stroke-linecap="round"/></svg>`;

const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1d1c21"/><path d="M32 9 L42 27 C42 33 38 38 32 41 C26 38 22 33 22 27 Z" fill="#fcf5ec"/></svg>`,
)}`;

const CSS = `
:root{--paper:#fcf5ec;--page:#fff;--wash:#f4e4d8;--line:#e2cfbc;--muted:#8a6a4a;--sepia:#5e3f1b;--vandyke:#493020;--ink:#1d1c21;--blush:#f1bcc4;--danger:#a21727}
html{background:var(--paper)}
body{margin:0;background:var(--paper);color:var(--sepia);font-family:"Figtree Variable",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
::selection{background:var(--blush);color:var(--ink)}
.ptp-top{max-width:1100px;margin:0 auto;padding:32px 24px 8px;display:flex;align-items:center;gap:16px}
.ptp-top h1{margin:0;font:italic 600 34px/1.1 "Fraunces Variable",Georgia,serif;color:var(--ink);letter-spacing:-.01em}
.ptp-top p{margin:4px 0 0;color:var(--muted);font-size:15px}
.ptp-pill{margin-left:auto;background:var(--wash);color:var(--sepia);border-radius:999px;padding:6px 14px;font-size:13px;font-weight:600;white-space:nowrap}
.swagger-ui{font-family:"Figtree Variable",system-ui,sans-serif;color:var(--sepia)}
.swagger-ui .wrapper{max-width:1100px;padding:0 24px}
.swagger-ui .topbar{display:none}
.swagger-ui .info{margin:16px 0 8px}
.swagger-ui .info .title{font-size:0;line-height:0;font-family:"Fraunces Variable",Georgia,serif;color:var(--ink)}
.swagger-ui .info .title small{font-size:12px;line-height:1.4;background:var(--wash);color:var(--sepia);border-radius:999px;padding:2px 10px}
.swagger-ui .info p,.swagger-ui .info li,.swagger-ui .markdown p,.swagger-ui table thead tr td,.swagger-ui table thead tr th,.swagger-ui .parameter__name,.swagger-ui .response-col_status,.swagger-ui label,.swagger-ui .tab li{color:var(--sepia);font-family:inherit}
.swagger-ui .scheme-container{background:var(--page);box-shadow:none;border-bottom:1px solid var(--line);padding:16px 0}
.swagger-ui .opblock-tag{font-family:"Fraunces Variable",Georgia,serif;color:var(--ink);border-bottom:1px solid var(--line)}
.swagger-ui .opblock{border-radius:16px;border:1px solid var(--line);background:var(--page);box-shadow:0 1px 2px rgba(73,48,32,.08),0 8px 24px -12px rgba(73,48,32,.18);margin:0 0 14px}
.swagger-ui .opblock .opblock-summary{border:0}
.swagger-ui .opblock .opblock-summary-method{border-radius:10px;background:var(--ink);font-family:inherit;min-width:70px}
.swagger-ui .opblock.opblock-get .opblock-summary-method{background:var(--sepia)}
.swagger-ui .opblock.opblock-get,.swagger-ui .opblock.opblock-post,.swagger-ui .opblock.opblock-put,.swagger-ui .opblock.opblock-patch,.swagger-ui .opblock.opblock-delete{background:var(--page);border-color:var(--line)}
.swagger-ui .opblock.opblock-delete .opblock-summary-method{background:var(--danger)}
.swagger-ui .opblock .opblock-section-header{background:var(--wash);box-shadow:none}
.swagger-ui .opblock .opblock-section-header h4,.swagger-ui .opblock-description-wrapper p{color:var(--sepia);font-family:inherit}
.swagger-ui .btn{border-radius:12px;font-family:inherit;font-weight:600;box-shadow:none;border-color:var(--ink);color:var(--ink)}
.swagger-ui .btn.execute{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.swagger-ui .btn.execute:hover{background:#38363a}
.swagger-ui .btn.cancel{border-color:var(--danger);color:var(--danger)}
.swagger-ui .btn.try-out__btn{border-color:var(--sepia);color:var(--sepia)}
.swagger-ui input[type=text],.swagger-ui textarea,.swagger-ui select{border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit}
.swagger-ui .responses-inner h4,.swagger-ui .responses-inner h5{color:var(--sepia)}
.swagger-ui .highlight-code>.microlight,.swagger-ui .microlight{background:var(--ink)!important;border-radius:12px}
.swagger-ui section.models{border:1px solid var(--line);border-radius:16px;background:var(--page)}
.swagger-ui section.models h4{font-family:"Fraunces Variable",Georgia,serif;color:var(--ink)}
.swagger-ui .model-box,.swagger-ui .model{color:var(--sepia);font-family:inherit}
.swagger-ui a{color:var(--vandyke)}
.swagger-ui :focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media (max-width:640px){.ptp-top{flex-wrap:wrap;padding:20px 16px 0}.ptp-top h1{font-size:28px}.ptp-pill{margin-left:0}.swagger-ui .wrapper{padding:0 16px}}
`;

export function swaggerHtml(specUrl: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<meta name="robots" content="noindex"/>
<title>Pen to Paper API</title>
<link rel="icon" href="${FAVICON}"/>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/fraunces@5/full-italic.css"/>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/figtree@5/index.css"/>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@${SWAGGER_UI_VERSION}/swagger-ui.css"/>
<style>${CSS}</style>
</head>
<body>
<header class="ptp-top">${NIB}<div><h1>Pen to Paper API</h1><p>Try every endpoint right here. Nothing is saved unless you send it.</p></div><span class="ptp-pill">Interactive docs</span></header>
<div id="swagger"></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@${SWAGGER_UI_VERSION}/swagger-ui-bundle.js"></script>
<script>
window.ui = SwaggerUIBundle({
  url: ${JSON.stringify(specUrl)},
  dom_id: "#swagger",
  deepLinking: true,
  docExpansion: "list",
  tryItOutEnabled: true,
  displayRequestDuration: true,
  persistAuthorization: true,
  defaultModelsExpandDepth: 0,
  syntaxHighlight: { theme: "monokai" }
});
</script>
</body>
</html>`;
}
