// The brand on every page: logo, tab icons, browser colour and share image.
// Files come from the approved identity (Brand Identity / 02 Logo / Final files) and are used
// as delivered. The logo is black on Moonlight pages and white on dark ones; it is never typed.
export const night='#0a0b0d';
export const moonlight='#f2f4f6';
export const shareImage='images/brand/share.jpg';
export const themeColor=`<meta name="theme-color" content="${moonlight}">`;
export const logo=(prefix='',height=40)=>`<img src="${prefix}images/brand/logo-black.svg" alt="Himanshu Narwaria" width="${Math.round(height*5.74)}" height="${height}">`;
export const icons=(prefix='',indent='  ')=>[
  `<link rel="icon" href="${prefix}favicon.ico" sizes="32x32">`,
  `<link rel="icon" type="image/svg+xml" href="${prefix}images/brand/favicon.svg">`,
  `<link rel="icon" type="image/png" sizes="192x192" href="${prefix}images/brand/icon-192.png">`,
  `<link rel="apple-touch-icon" href="${prefix}images/brand/apple-touch-icon.png">`
].join('\n'+indent);
