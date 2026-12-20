(() => {
  const entries = [
    ...Array.from(
      document.querySelectorAll('.publication .paper .info h2'),
      el => ({
        el,
        kind: 'title',
        original: el.innerHTML,
        expanded: false
      })
    ),
    ...Array.from(
      document.querySelectorAll('.publication .paper .info h3'),
      el => ({
        el,
        kind: 'authors',
        original: el.innerHTML,
        expanded: false
      })
    )
  ];

  function fitsOneLine(el) {
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight);

    return el.getBoundingClientRect().height < lineHeight * 1.5 &&
           el.scrollWidth <= el.clientWidth + 1;
  }

  function makeToggle(entry, expanded) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'inline-ellipsis';
    button.textContent = expanded ? '−' : '...';

    button.setAttribute('aria-expanded', expanded);
    button.setAttribute(
      'aria-label',
      (expanded ? 'Collapse ' : 'Show full ') +
      (entry.kind === 'title' ? 'title' : 'author list')
    );

    button.title = button.getAttribute('aria-label');

    button.onclick = () => {
      entry.expanded = !expanded;
      render(entry);
      entry.el.querySelector('.inline-ellipsis')?.focus();
    };

    return button;
  }

  // Shorten long titles
  function shortenTitle(entry) {
    const el = entry.el;
    const words = el.textContent.trim().split(/\s+/);

    function show(count) {
      const text = words.slice(0, count).join(' ');

      el.replaceChildren(
        text ? text + ' ' : '',
        makeToggle(entry, false)
      );
    }

    let low = 0;
    let high = words.length - 1;
    let best = 0;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);

      show(mid);

      if (fitsOneLine(el)) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    show(best);
  }

  // Shorten long author lists
  function shortenAuthors(entry) {
    const el = entry.el;
    const me = el.querySelector('.me');

    if (!me) return;

    const range = document.createRange();
    range.selectNodeContents(el);
    range.setEndAfter(me);

    const prefix = range.cloneContents();

    const tailRange = document.createRange();
    tailRange.selectNodeContents(el);
    tailRange.setStartAfter(me);

    const match = tailRange.toString().trim()
      .match(/^([*†‡]*)\s*,\s*(.*)$/s);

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
        makeToggle(entry, false),
        ' ' + lastAuthors.join(', ') + ', and ' + lastName
      );

      if (fitsOneLine(el)) return;
    }
  }

  // Render title or authors
  function render(entry) {
    const el = entry.el;

    el.innerHTML = entry.original;

    if (entry.kind === 'authors' && el.textContent.includes('[...]')) {
      el.innerHTML = entry.original.replace(/\[\.\.\.\]/g, '...');
      return;
    }

    if (entry.expanded) {
      el.append(' ', makeToggle(entry, true));
      return;
    }

    if (fitsOneLine(el)) return;

    if (entry.kind === 'title') {
      shortenTitle(entry);
    } else {
      shortenAuthors(entry);
    }
  }

  function refresh() {
    entries.forEach(render);
  }

  refresh();

  let frame;

  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(refresh);
  });

  document.fonts.ready.then(refresh);
})();
