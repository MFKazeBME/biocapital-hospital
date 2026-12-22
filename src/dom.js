// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
const MASKS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const $ = (id) => document.getElementById(id);

export const esc = (text) => String(text).replace(/[&<>"']/g, (mark) => MASKS[mark]);
