(function () {
  const allowedTags = new Set([
    'P', 'BR', 'H2', 'H3', 'H4', 'STRONG', 'B', 'EM', 'I', 'U',
    'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A', 'IMG', 'DIV', 'SPAN', 'HR',
    'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD', 'CAPTION'
  ]);
  const blockedTags = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'TEMPLATE', 'HEAD']);
  const allowedStyles = new Set([
    'color', 'background-color', 'font-size', 'font-family', 'font-weight',
    'font-style', 'text-decoration', 'text-align'
  ]);

  function safeUrl(value, image) {
    const url = (value || '').trim();
    if (/^https?:\/\//i.test(url)) return url;
    if (!image && /^mailto:/i.test(url)) return url;
    if (image && /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(url)) return url;
    return '';
  }

  function sanitizeRichContent(html) {
    const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');

    function cleanNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent || '');
      if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();

      const tag = node.tagName.toUpperCase();
      if (blockedTags.has(tag)) return document.createDocumentFragment();
      if (!allowedTags.has(tag)) {
        const fragment = document.createDocumentFragment();
        Array.from(node.childNodes).forEach(child => fragment.appendChild(cleanNode(child)));
        return fragment;
      }

      const clean = document.createElement(tag.toLowerCase());
      if (tag === 'A') {
        const href = safeUrl(node.getAttribute('href'), false);
        if (href) {
          clean.setAttribute('href', href);
          clean.setAttribute('target', '_blank');
          clean.setAttribute('rel', 'noopener noreferrer');
        }
      }
      if (tag === 'IMG') {
        const src = safeUrl(node.getAttribute('src'), true);
        if (!src) return document.createDocumentFragment();
        clean.setAttribute('src', src);
        clean.setAttribute('alt', node.getAttribute('alt') || '');
        clean.setAttribute('loading', 'lazy');
      }
      if (tag === 'TD' || tag === 'TH') {
        ['colspan', 'rowspan'].forEach(attribute => {
          const value = node.getAttribute(attribute);
          if (value && /^\d{1,2}$/.test(value)) clean.setAttribute(attribute, value);
        });
      }

      const style = node.getAttribute('style') || '';
      style.split(';').forEach(rule => {
        const separator = rule.indexOf(':');
        if (separator < 0) return;
        const property = rule.slice(0, separator).trim().toLowerCase();
        const value = rule.slice(separator + 1).trim();
        if (!allowedStyles.has(property) || /url\s*\(|expression\s*\(|[<>]/i.test(value)) return;
        if (property === 'text-align' && !/^(left|right|center|justify)$/i.test(value)) return;
        if (property === 'font-size' && !/^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i.test(value)) return;
        clean.style.setProperty(property, value);
      });

      if (tag !== 'IMG') {
        Array.from(node.childNodes).forEach(child => clean.appendChild(cleanNode(child)));
      }
      return clean;
    }

    const output = document.createElement('div');
    Array.from(parsed.body.childNodes).forEach(node => output.appendChild(cleanNode(node)));
    return output.innerHTML;
  }

  function textFromRichContent(html) {
    const parsed = new DOMParser().parseFromString(sanitizeRichContent(html), 'text/html');
    return (parsed.body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function sanitizeImageUrl(value) {
    return safeUrl(value, true);
  }

  window.DrishtiContent = { sanitizeRichContent, textFromRichContent, sanitizeImageUrl };
})();
