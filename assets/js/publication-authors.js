(() => {
  const authorLists = Array.from(
    document.querySelectorAll('.publication .paper .info h3')
  ).map(el => ({
    el,
    original: el.innerHTML,
    expanded: false
  }));

  function updateAuthors(entry) {
    const { el, original } = entry;

    el.innerHTML = original;

    const me = el.querySelector('.me');
    const fullText = el.textContent.trim();

    if (!me || fullText.includes('[...]')) return;

    function fitsOneLine() {
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
      return el.getBoundingClientRect().height <= lineHeight + 1;
    }

    function makeToggle(text, expanded) {
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'author-toggle';
      button.textContent = text;
      button.title = expanded ? 'Collapse authors' : 'Show all authors';
      button.setAttribute('aria-label', button.title);
      button.setAttribute('aria-expanded', expanded);

      button.onclick = () => {
        entry.expanded = !expanded;
        updateAuthors(entry);
        el.querySelector('.author-toggle')?.focus();
      };

      return button;
    }

    if (entry.expanded) {
      el.append(' ', makeToggle('[-]', true));
      return;
    }

    if (fitsOneLine()) return;

    const range = document.createRange();
    range.selectNodeContents(el);
    range.setEndAfter(me);

    const prefix = range.cloneContents();

    const tailRange = document.createRange();
    tailRange.selectNodeContents(el);
    tailRange.setStartAfter(me);

    const tail = tailRange.toString().trim();
    const match = tail.match(/^([*†‡]*)\s*,\s*(.*)$/s);

    if (!match) return;

    const marker = match[1];

    const remaining = match[2]
      .split(/,(?!\s*(?:Jr\.?|Sr\.?|II|III|IV)(?=\s*(?:,|$)))\s*/i)
      .map(name => name.trim().replace(/^and\s+/i, ''))
      .filter(Boolean);

    for (const count of [3, 2]) {
      if (remaining.length <= count) continue;

      const lastAuthors = remaining.slice(-count);
      const lastName = lastAuthors.pop();

      el.replaceChildren(prefix.cloneNode(true));

      el.append(
        marker + ', ',
        makeToggle('[...]', false),
        ' ' + lastAuthors.join(', ') + ', and ' + lastName
      );

      if (fitsOneLine()) return;
    }
  }

  function refreshAuthors() {
    authorLists.forEach(updateAuthors);
  }

  refreshAuthors();

  window.addEventListener('resize', refreshAuthors);
  document.fonts.ready.then(refreshAuthors);
})();
