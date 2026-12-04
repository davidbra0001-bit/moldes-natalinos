# Fábrica de Mimos Natalinos

Crie a landing page completa Fábrica de Mimos Natalinos, PT-BR, React TS Tailwind shadcn GSAP ScrollTrigger, mobile-first. Estética editorial natalina premium, verde #0C2117 vermelho #A71930 dourado #D9B66F creme #FFF5E6, Playfair Display + Plus Jakarta Sans, imagens ilustrativas originais de cones natalinos de papel recheados de doces. Hero H1 “Antes de gastar uma fortuna com lembrancinhas de Natal, veja o que você consegue fazer com uma simples folha de papel.” Sub “Transforme papel em presentes encantadores com mais de 500 moldes natalinos prontos para imprimir, recortar e montar.” CTA QUERO MEUS +500 MOLDES, a partir de R$10. Seções: benefícios, antes/depois “Parece comprado em uma loja. Mas foi você quem fez.”, quatro passos imprimir recortar montar surpreender, catálogo horizontal lightbox, emocional “O melhor presente nem sempre é o mais caro. É aquele que carrega um pedacinho de você.”, renda extra com simulador quantidade/preço/custo/margem e ressalva, seis bônus com mockups (tags, caixinhas, cartões, manual montagem, guia Natal Lucrativo, kit divulgação WhatsApp), testimonials reais configuráveis ocultos até preenchimento, ancoragem por benefícios sem valores falsos, dois planos: Essencial R$10 +500 moldes tutorial básico acesso imediato garantia 7 dias; Premium R$27,90 tudo do essencial, biblioteca por categorias, tutorial completo, seis bônus, garantia 30 dias. Clique Essencial abre popup “Espere! Seu Natal pode ficar ainda mais completo.” upgrade Premium R$20 total, aceitar ou recusar facilmente e seguir R$10. Premium direto R$27,90. Garantia, FAQ 10 perguntas, final “Daqui a alguns dias, será Natal. O que você vai criar até lá?”, rodapé legal. GSAP reveal scroll, stagger, parallax sutil, neve leve, sticky CTA mobile, modal acessível, FAQ animado, reduced motion, imagens otimizadas. Config central de preços, checkout, bônus, licença, garantias, avaliações, data real da campanha, Meta Pixel consent-aware, UTMs. Sem checkout fictício, avaliações inventadas, contador falso ou promessa lucro. Configurar placeholders explícitos para checkout e ativos não fornecidos; confirmar condições comerciais antes de publicar. Não publicar automaticamente. Entregue página funcional, não apenas plano.

## Desenvolvimento

Requer [Bun](https://bun.sh) (ou Node.js 22+ com npm).

```sh
bun install
bun run dev     # servidor de desenvolvimento
bun run test    # testes
bun run build   # build de produção
```

Valores comerciais (preços, checkout, bônus, avaliações, identidade legal) ficam em `src/config/campaign.ts`.

## Meta Pixel + API de Conversões

O pixel (ID em `src/config/campaign.ts`) só carrega depois do consentimento de cookies.
Os eventos padrão (PageView, ViewContent, AddToCart, InitiateCheckout) também são enviados
pelo servidor via API de Conversões, com o mesmo `event_id` para deduplicação.

Variáveis de ambiente do servidor (Vercel → Settings → Environment Variables):

| Variável | Uso |
|---|---|
| `META_CAPI_ACCESS_TOKEN` | Token da API de Conversões. Sem ela, o envio pelo servidor fica desligado. |
| `META_TEST_EVENT_CODE` | Só durante testes (ex.: `TEST59251`). Remova depois: com ela, todos os eventos viram teste. |
| `META_PIXEL_ID` | Opcional; por padrão usa o ID do `campaign.ts`. |

## Multilanguage (automatic by visitor IP)

The landing page is rendered on the server in the visitor's language: English, German, French, Spanish, Italian, Portuguese or Dutch.

How the language is picked, in order:

1. `?lang=de` (or `fr`, `es`, `it`, `pt`, `nl`, `en`) in the URL — also saved in the `fmn_locale` cookie.
2. The `fmn_locale` cookie (set by the language selector in the header).
3. The visitor's country from the IP (`x-vercel-ip-country` on Vercel). Multilingual countries (CH, BE, LU) use the browser language to choose; otherwise CH → de, BE → nl, LU → fr.
4. The browser's `Accept-Language`, then English.

Country map: `src/i18n/locales.ts`. Texts: `src/i18n/messages/*.ts` (a test checks every language has the same keys as `en.ts`).
Plan prices are always shown in US dollars, because the checkout charges USD. Every Meta event carries `content_language` and `visitor_country`.
