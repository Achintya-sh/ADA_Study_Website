/* ===== ADASiteShell: Multi-Page Atlas, Workbench Split View, Resizable Sidebars, Command Hub & ⌘K Search ===== */
(function () {
  var STOPS_CATALOG = [
    { id: 'ch0', num: '0', title: 'Prerequisites primer', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'python arrays loops recursion indexing dicts sets' },
    { id: 'b0', num: '0.5', title: 'Tracing code by hand', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'dry run trace invariants table' },
    { id: 'ch1', num: '1', title: 'Problem-solving foundations', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'brute force constraints edge cases subtasks' },
    { id: 'b1', num: '1.5', title: 'Growth, limits and induction', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'induction logarithms geometric series' },
    { id: 'ch2', num: '2', title: 'Complexity analysis', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'big o omega theta recurrence master theorem' },
    { id: 'ch14', num: '14', title: 'Contest toolkit', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'prefix sums difference array two pointers sliding window binary search on answer bisect bitmask' },
    { id: 'ch16', num: '16', title: 'Contest readiness', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'constraints to algorithm python pitfalls recursion limit template sheet explain aloud mock' },
    { id: 'ch18', num: '18', title: 'Python toolkit: the standard library', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'sys deque heapq bisect itertools functools counter defaultdict math isqrt standard library' },
    { id: 'ch19', num: '19', title: 'Exam patterns: what the assignments ask', group: 'solved', kind: 'stop', ladTopic: 'arr', keywords: 'priority topics frequency assignments contests mid sem end sem patterns revision plan' },
    { id: 'ch20', num: '20', title: 'Solved: sorting, trees and heaps', group: 'solved', kind: 'stop', ladTopic: 'bst', keywords: 'solved quick sort partition bst inorder deletion lca floor ceil heap insert delete heapify priority queue top k kth largest tree depth balanced right view' },
    { id: 'ch21', num: '21', title: 'Solved: backtracking', group: 'solved', kind: 'stop', ladTopic: 'bt', keywords: 'solved backtracking subsets combination sum permutations n queens sudoku word search palindrome partition ip address' },
    { id: 'ch22', num: '22', title: 'Solved: graphs', group: 'solved', kind: 'stop', ladTopic: 'graph', keywords: 'solved graph bfs dfs connected components cycle detection dijkstra topological sort course schedule alien dictionary islands grid' },
    { id: 'ch23', num: '23', title: 'Solved: dynamic programming and leftovers', group: 'solved', kind: 'stop', ladTopic: 'dp', keywords: 'solved dynamic programming lcs lis edit distance unique paths stocks knapsack russian doll bitonic' },
    { id: 'ch24', num: '24', title: 'Solved: greedy', group: 'solved', kind: 'stop', ladTopic: 'greedy', keywords: 'solved greedy intervals meeting rooms gas station candy balloons fractional knapsack stock' },
    { id: 'ch25', num: '25', title: 'Solved: 1D DP, knapsack and the rest', group: 'solved', kind: 'stop', ladTopic: 'dp', keywords: 'solved 1d dp frog jump house robber knapsack coin change subset sum partition fibonacci' },
    { id: 'ch26', num: '26', title: 'Must-do: questions you should be able to solve', group: 'solved', kind: 'stop', ladTopic: 'all', keywords: 'must do checklist be able to solve priority tiers newton questions links solutions family approach' },
    { id: 'ch17', num: '17', title: 'Appendix: beyond the outline', group: 'found', kind: 'stop', ladTopic: 'arr', keywords: 'merge sort inversions amortised analysis hashing lca scc bridges segment tree' },
    { id: 'b2', num: '2.5', title: 'Swaps, pointers and partitions', group: 'trees', kind: 'stop', ladTopic: 'sort', keywords: 'partition lomuto hoare two pointers' },
    { id: 'ch3', num: '3', title: 'Quick Sort', group: 'trees', kind: 'stop', ladTopic: 'sort', keywords: 'quicksort pivot partition quickselect dutch national flag' },
    { id: 'b3', num: '3.5', title: 'Names, references, linked lists', group: 'trees', kind: 'stop', ladTopic: 'bst', keywords: 'pointers references nodes recursion' },
    { id: 'ch4', num: '4', title: 'Binary Search Trees', group: 'trees', kind: 'stop', ladTopic: 'bst', keywords: 'bst insert delete validate inorder lca' },
    { id: 'b4', num: '4.5', title: 'Complete trees and priority queues', group: 'trees', kind: 'stop', ladTopic: 'heap', keywords: 'complete binary tree array indexing parent child' },
    { id: 'ch5', num: '5', title: 'Heaps', group: 'trees', kind: 'stop', ladTopic: 'heap', keywords: 'heapq min heap max heap sift up sift down top k median' },
    { id: 'ch13', num: '13', title: 'Monotonic stacks and queues', group: 'trees', kind: 'stop', ladTopic: 'mono', keywords: 'monotonic stack next greater element histogram sliding window deque' },
    { id: 'b5', num: '5.5', title: 'Counting choices', group: 'bt', kind: 'stop', ladTopic: 'bt', keywords: 'permutations subsets decision tree' },
    { id: 'ch6', num: '6', title: 'Backtracking', group: 'bt', kind: 'stop', ladTopic: 'bt', keywords: 'backtracking subsets permutations n queens pruning' },
    { id: 'b6', num: '6.5', title: 'Pairs, sets and grids', group: 'graph', kind: 'stop', ladTopic: 'graph', keywords: 'grid neighbours visited set' },
    { id: 'ch7', num: '7', title: 'Graphs: concepts and representation', group: 'graph', kind: 'stop', ladTopic: 'graph', keywords: 'adjacency list matrix directed undirected degree' },
    { id: 'b7', num: '7.5', title: 'One loop, two bags', group: 'graph', kind: 'stop', ladTopic: 'graph', keywords: 'stack queue lifo fifo' },
    { id: 'ch8', num: '8', title: 'DFS and BFS', group: 'graph', kind: 'stop', ladTopic: 'graph', keywords: 'dfs bfs connected components shortest path bipartite cycle functional graph chakravyuh' },
    { id: 'ch12', num: '12', title: 'Graphs II: order, cycles, weights', group: 'graph', kind: 'stop', ladTopic: 'g2', keywords: 'topological sort kahn dijkstra bellman ford floyd warshall mst kruskal prim union find dsu' },
    { id: 'b8', num: '8.5', title: 'Caches and greedy choices', group: 'dp', kind: 'stop', ladTopic: 'dp', keywords: 'memoization overlapping subproblems optimal substructure' },
    { id: 'ch9', num: '9', title: 'Dynamic Programming I', group: 'dp', kind: 'stop', ladTopic: 'dp', keywords: '1d dp climbing stairs house robber coin change lis' },
    { id: 'b9', num: '9.5', title: 'Prefixes and 2D tables', group: 'dp', kind: 'stop', ladTopic: 'dp', keywords: '2d grid table state transitions' },
    { id: 'ch10', num: '10', title: 'Dynamic Programming II (2D)', group: 'dp', kind: 'stop', ladTopic: 'dp', keywords: 'knapsack 0/1 unbounded lcs edit distance space optimisation' },
    { id: 'ch11', num: '11', title: 'Greedy algorithms', group: 'dp', kind: 'stop', ladTopic: 'greedy', keywords: 'greedy exchange argument intervals scheduling fractional knapsack' },
    { id: 'ch15', num: '15', title: 'Bridges: tools you know, combined', group: 'dp', kind: 'stop', ladTopic: 'dp', keywords: 'tree dp dag dp binary search + graph dsu two heaps trie' },
    { id: 'b10', num: '10.5', title: 'Choosing the technique', group: 'exam', kind: 'stop', ladTopic: 'dp', keywords: 'decision tree complexity table' },
    { id: 'ladder', num: 'L', title: 'The Ladder (380 Problems & Vault)', group: 'ladder', kind: 'ladder', ladTopic: 'all', keywords: 'codeforces leetcode cses vault xp rank mocks' },
    { id: 'mock', num: 'X1', title: 'Mock quiz exam', group: 'exam', kind: 'exam', keywords: '20 question mock test' },
    { id: 'drills', num: 'X2', title: 'Syntax recall drills', group: 'exam', kind: 'exam', keywords: 'fill in the blank python syntax' },
    { id: 'bugs', num: 'X3', title: 'Spot the bug', group: 'exam', kind: 'exam', keywords: 'bug hunt debugging off by one' },
    { id: 'order', num: 'X4', title: 'Put the lines in order', group: 'exam', kind: 'exam', keywords: 'parsons puzzles line ordering' },
    { id: 'mistakes', num: 'X5', title: 'My mistakes', group: 'exam', kind: 'exam', keywords: 'spaced repetition mistake deck' },
    { id: 'practice', num: 'X6', title: 'Practice problems', group: 'exam', kind: 'exam', keywords: 'curated problem list' },
    { id: 'cards', num: 'X7', title: 'Flashcards and glossary', group: 'exam', kind: 'exam', keywords: 'flashcards definitions terms' },
    { id: 'cheat', num: 'X8', title: 'Cheat sheet', group: 'exam', kind: 'exam', keywords: 'templates summary complexities' }
  ];

  var EXAM_IDS = { mock: 1, drills: 1, bugs: 1, order: 1, mistakes: 1, practice: 1, cards: 1, cheat: 1 };
  var CATALOG_BY_ID = {};
  STOPS_CATALOG.forEach(function (it) { CATALOG_BY_ID[it.id] = it; });

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setAttrSafe(el, k, v) {
    if (el && typeof el.setAttribute === 'function') el.setAttribute(k, String(v));
  }

  function removeAttrSafe(el, k) {
    if (!el) return;
    if (typeof el.removeAttribute === 'function') el.removeAttribute(k);
    else if (typeof el.setAttribute === 'function') el.setAttribute(k, '');
  }

  function setCssVar(el, prop, val) {
    if (!el || !el.style) return;
    if (typeof el.style.setProperty === 'function') el.style.setProperty(prop, val);
    else el.style[prop] = val;
  }

  function removeCssVar(el, prop) {
    if (!el || !el.style) return;
    if (typeof el.style.removeProperty === 'function') el.style.removeProperty(prop);
    else delete el.style[prop];
  }

  function isMobileViewport() {
    return typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 900px)').matches;
  }

  function detectPageContext() {
    if (typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.pageKind) {
      return document.body.dataset.pageKind; // 'root' | 'stop' | 'exam'
    }
    if (typeof location !== 'undefined' && location.pathname) {
      if (location.pathname.indexOf('/stops/') !== -1) return 'stop';
      if (location.pathname.indexOf('/exam/') !== -1) return 'exam';
    }
    return 'root';
  }

  function resolveInternalHref(hashOrId, fromContext) {
    var ctx = fromContext || detectPageContext();
    var raw = String(hashOrId || '').trim();
    if (!raw) return '#';
    var id = raw.charAt(0) === '#' ? raw.slice(1) : raw;

    // Legacy dissolved stop mapping
    var legacyMap = { c1: 'ch14', c2: 'ch8', c3: 'ch10', c4: 'ch11', c5: 'ladder', e0: 'ch8', e1: 'ch14', e2: 'ch10', e3: 'ch12', e4: 'ladder' };
    if (legacyMap[id]) id = legacyMap[id];

    var prefix = (ctx === 'stop' || ctx === 'exam') ? '../' : '';

    if (id === 'hub' || id === 'top') return prefix + 'hub.html';
    if (id === 'ladder' || id.indexOf('v-') === 0) {
      return prefix + 'ladder.html' + (id.indexOf('v-') === 0 ? '#' + id : '');
    }
    if (EXAM_IDS[id]) {
      return (ctx === 'exam' ? '' : prefix + 'exam/') + id + '.html';
    }
    if (/^(ch\d+|b\d+)$/.test(id)) {
      return (ctx === 'stop' ? '' : prefix + 'stops/') + id + '.html';
    }
    return '#' + id;
  }

  function getLadderArray() {
    if (typeof window === 'undefined') return [];
    if (Array.isArray(window.LADDER2)) return window.LADDER2;
    if (Array.isArray(window.LADDER)) return window.LADDER;
    if (window.LADDER && typeof window.LADDER === 'object') {
      var flat = [];
      Object.keys(window.LADDER).forEach(function (topic) {
        var list = window.LADDER[topic];
        if (Array.isArray(list)) {
          list.forEach(function (p) {
            flat.push({ k: String(p.id), t: p.id + '. ' + p.t, src: 'LC', topic: topic, pat: p.p || '' });
          });
        }
      });
      return flat;
    }
    return [];
  }

  function searchCorpus(query, fromContext) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    var ctx = fromContext || detectPageContext();
    var results = [];

    STOPS_CATALOG.forEach(function (item) {
      var hay = (item.num + ' ' + item.title + ' ' + item.keywords + ' ' + item.id).toLowerCase();
      if (hay.indexOf(q) !== -1) {
        results.push({
          kind: item.kind,
          id: item.id,
          badge: item.num,
          title: item.title,
          sub: item.group.toUpperCase(),
          href: resolveInternalHref('#' + item.id, ctx)
        });
      }
    });

    var ladder = getLadderArray();
    ladder.forEach(function (row) {
      var title = row.t || row.name || row.title || row[1] || '';
      var pat = row.pat || row.pattern || row[3] || '';
      var topic = row.topic || row.t || row[2] || '';
      var id = String(row.k || row.id || row.key || row[0] || '');
      var hay = (id + ' ' + title + ' ' + pat + ' ' + topic).toLowerCase();
      if (hay.indexOf(q) !== -1 && results.length < 35) {
        var cleanFilter = title.replace(/^(CF\s+\S+\s+|CSES\s+|\d+\.\s+)/i, '').trim() || title;
        var ladHref = (row.orig && row.u && String(row.u).indexOf('#v-') === 0)
          ? resolveInternalHref(row.u, ctx)
          : (resolveInternalHref('#ladder', ctx) + '?q=' + encodeURIComponent(cleanFilter));
        results.push({
          kind: 'ladder',
          id: id,
          badge: row.src || 'LADDER',
          title: title + (pat ? ' — ' + pat : ''),
          sub: 'Ladder · ' + String(topic).toUpperCase(),
          href: ladHref
        });
      }
    });

    return results;
  }

  function buildStopTocData(sectionEl) {
    if (!sectionEl || typeof sectionEl.querySelectorAll !== 'function') return [];
    var items = [];
    var idx = 0;
    var quizIdx = 0;
    var ideaIdx = 0;
    var nodes = sectionEl.querySelectorAll('h3, .box.idea .lbl, .lab, .quiz');
    Array.prototype.forEach.call(nodes, function (node) {
      idx++;
      var label = '';
      if (node.tagName === 'H3') {
        label = (node.textContent || '').trim();
      } else if (node.classList && node.classList.contains('lbl')) {
        ideaIdx++;
        label = ideaIdx === 1 ? 'Big Idea' : 'Big Idea #' + ideaIdx;
        node = node.parentElement || node;
      } else if (node.classList && node.classList.contains('lab')) {
        var rawLabTitle = node.getAttribute('data-title') || node.getAttribute('data-w') || 'Interactive';
        label = rawLabTitle.indexOf('Lab') === 0 ? rawLabTitle : ('Lab: ' + rawLabTitle);
      } else if (node.classList && node.classList.contains('quiz')) {
        quizIdx++;
        var qHead = node.querySelector && node.querySelector('.qhead strong');
        var qTitle = qHead ? (qHead.textContent || '').trim() : 'Check Yourself Quiz';
        label = quizIdx === 1 ? qTitle : (qTitle + ' #' + quizIdx);
      }
      if (!label) return;
      if (!node.id) {
        node.id = (sectionEl.id || 'sec') + '-sub-' + idx;
      }
      items.push({ id: node.id, label: label });
    });
    return items;
  }

  /* ---------- Theme Synchronization (#topThemeBtn <-> #themeBtn <-> <meta name="color-scheme">) ---------- */
  function getEffectiveTheme() {
    if (typeof document === 'undefined' || !document.documentElement) return 'light';
    var explicit = document.documentElement.getAttribute && document.documentElement.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') return explicit;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function syncThemeControls() {
    if (typeof document === 'undefined') return;
    var cur = getEffectiveTheme();
    var meta = document.querySelector && document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = cur;
    var topBtn = document.getElementById('topThemeBtn');
    if (topBtn) {
      topBtn.textContent = cur === 'dark' ? '☀️' : '🌙';
      var tip = cur === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      setAttrSafe(topBtn, 'title', tip);
      setAttrSafe(topBtn, 'aria-label', tip);
    }
  }

  function setThemeExplicit(nextTheme) {
    if (typeof document === 'undefined' || !document.documentElement) return;
    var next = nextTheme === 'dark' ? 'dark' : 'light';
    setAttrSafe(document.documentElement, 'data-theme', next);
    try {
      localStorage.setItem('ada-theme2', JSON.stringify(next));
    } catch (_) {}
    syncThemeControls();
  }

  /* ---------- Live DOM Docking for Split Workbench (Code, Labs, Quiz) ---------- */
  var activeWbTab = 'code';
  var dockedItems = []; // [{ node, placeholder }]

  function restoreDockedNodes() {
    while (dockedItems.length > 0) {
      var entry = dockedItems.pop();
      if (entry && entry.node && entry.placeholder && entry.placeholder.parentNode) {
        entry.placeholder.parentNode.replaceChild(entry.node, entry.placeholder);
      }
    }
  }

  function getActiveStageSection() {
    if (typeof document === 'undefined') return null;
    var stage = document.getElementById('activeStopStage');
    if (stage && typeof stage.querySelector === 'function') {
      return stage.querySelector('section.topic');
    }
    return document.querySelector('main section.topic');
  }

  function getStopWorkbenchCounts(activeSec) {
    if (!activeSec || typeof activeSec.querySelectorAll !== 'function') {
      return { code: 0, labs: 0, quiz: 0 };
    }
    var nCode = activeSec.querySelectorAll('pre.code').length;
    var nLabs = activeSec.querySelectorAll('.lab').length;
    var quizzes = activeSec.querySelectorAll('.quiz');
    var nQuizQuestions = activeSec.querySelectorAll('.quiz .q').length;
    return {
      code: nCode,
      labs: nLabs,
      quiz: nQuizQuestions || quizzes.length
    };
  }

  function updateWorkbenchTabBadges(dock, counts, hasActiveSec) {
    if (!dock || typeof dock.querySelectorAll !== 'function') return;
    var baseNames = { code: 'Code', labs: 'Labs', quiz: 'Quiz' };
    var tabs = dock.querySelectorAll('.wb-tab');
    Array.prototype.forEach.call(tabs, function (btn) {
      var key = btn.dataset && btn.dataset.wbTab;
      if (!key || !baseNames[key]) return;
      if (!hasActiveSec) {
        btn.textContent = baseNames[key];
        if (btn.classList) btn.classList.remove('is-empty');
        return;
      }
      var n = counts[key] || 0;
      btn.textContent = baseNames[key] + ' (' + n + ')';
      if (btn.classList) btn.classList.toggle('is-empty', n === 0);
    });
  }

  function inferCodeBlockMeta(pre, index) {
    var detailsParent = pre.closest ? pre.closest('details') : null;
    var summaryText = '';
    if (detailsParent) {
      var sumEl = detailsParent.querySelector('summary');
      if (sumEl) summaryText = (sumEl.textContent || '').trim();
    }
    var headingText = '';
    var cur = detailsParent || pre;
    while (cur && cur.previousElementSibling) {
      cur = cur.previousElementSibling;
      if (cur.tagName === 'H3' || cur.tagName === 'H4') {
        headingText = (cur.textContent || '').trim();
        break;
      }
      if (cur.querySelector) {
        var innerH = cur.querySelector('h3, h4');
        if (innerH) {
          headingText = (innerH.textContent || '').trim();
          break;
        }
      }
    }
    if (!headingText && pre.parentElement) {
      var pH = pre.parentElement.querySelector('h4, h3, .lvl');
      if (pH) headingText = (pH.textContent || '').trim();
    }
    var codeEl = pre.querySelector ? pre.querySelector('code') : null;
    var rawText = codeEl ? (codeEl.textContent || '') : (pre.textContent || '');
    var fnMatch = rawText.match(/^\s*(?:def|class)\s+([A-Za-z_]\w*)/m);
    var title = summaryText || headingText || (fnMatch ? ('def ' + fnMatch[1] + '(…)') : ('Template #' + (index + 1)));
    return {
      title: title,
      isSpoiler: !!detailsParent,
      codeHtml: codeEl ? codeEl.innerHTML : pre.innerHTML,
      rawText: rawText.replace(/\bCopy\s*$/, '').trim()
    };
  }

  function dockElementsIntoWorkbench(elementsList, bodyEl, kindLabel) {
    Array.prototype.forEach.call(elementsList, function (node, idx) {
      if (!node || !node.parentNode) return;
      var title = node.getAttribute('data-title') ||
        (node.querySelector && node.querySelector('.qhead strong') && node.querySelector('.qhead strong').textContent) ||
        (kindLabel + ' #' + (idx + 1));

      var placeholder = document.createElement('div');
      placeholder.className = 'wb-docked-placeholder';
      placeholder.innerHTML = '<span>⚡ <strong>' + escHtml(title) + '</strong> is docked in the Split Workbench →</span>' +
        '<button type="button" class="stb-btn wb-restore-inline-btn">Restore inline</button>';

      node.parentNode.replaceChild(placeholder, node);
      dockedItems.push({ node: node, placeholder: placeholder });

      var restoreBtn = placeholder.querySelector('.wb-restore-inline-btn');
      if (restoreBtn) {
        restoreBtn.addEventListener('click', function () {
          toggleWorkbench(false);
        });
      }

      var wrapper = document.createElement('div');
      wrapper.className = 'wb-item';
      wrapper.appendChild(node);
      bodyEl.appendChild(wrapper);
    });
  }

  function renderWorkbenchTab(tabName, allowAutoFallback) {
    activeWbTab = tabName || activeWbTab || 'code';
    if (typeof document === 'undefined') return;
    var dock = document.getElementById('workbenchDock');
    if (!dock) return;
    var body = document.getElementById('workbenchBody');
    if (!body) return;

    // Always restore any previously docked live DOM nodes before counting & re-rendering
    restoreDockedNodes();

    var activeSec = getActiveStageSection();
    var secGroup = (activeSec && activeSec.getAttribute && activeSec.getAttribute('data-group')) || 'found';
    setAttrSafe(dock, 'data-group', secGroup);

    var counts = getStopWorkbenchCounts(activeSec);
    if (allowAutoFallback && activeSec && !counts[activeWbTab]) {
      var order = ['code', 'labs', 'quiz'];
      for (var oi = 0; oi < order.length; oi++) {
        if (counts[order[oi]] > 0) {
          activeWbTab = order[oi];
          break;
        }
      }
    }

    updateWorkbenchTabBadges(dock, counts, !!activeSec);

    var tabs = dock.querySelectorAll('.wb-tab');
    Array.prototype.forEach.call(tabs, function (btn) {
      if (btn.dataset && btn.dataset.wbTab === activeWbTab) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    if (!activeSec) {
      var ctx = detectPageContext();
      var pfx = (ctx === 'stop' || ctx === 'exam') ? '../' : '';
      body.innerHTML =
        '<div class="wb-item">' +
          '<div class="wb-item-head"><span>🗺️ Command Hub Quick Workbench</span></div>' +
          '<p style="margin:0 0 10px;font-size:13px;color:var(--fs-muted)">Open any Stop to dock its Python templates, interactive step-by-step Labs, and Check-Yourself Quizzes side-by-side.</p>' +
          '<div style="display:flex;flex-direction:column;gap:6px;">' +
            '<a class="stb-btn" href="' + pfx + 'stops/ch12.html">⚡ Stop 12: Graphs II (Topo, Dijkstra, MST)</a>' +
            '<a class="stb-btn" href="' + pfx + 'stops/ch10.html">📐 Stop 10: 2D DP &amp; Knapsack Conversions</a>' +
            '<a class="stb-btn" href="' + pfx + 'stops/ch16.html">🧠 Stop 16: 13 Contest Memory Templates</a>' +
            '<a class="stb-btn" href="' + pfx + 'exam/cheat.html">📋 X8: One-Page Exam Cheat Sheet</a>' +
          '</div>' +
        '</div>';
      return;
    }

    if (activeWbTab === 'code') {
      var pres = activeSec.querySelectorAll('pre.code');
      if (!pres || !pres.length) {
        body.innerHTML = '<div class="wb-item"><strong>No code templates on this stop.</strong><p style="margin:6px 0 0;color:var(--fs-muted)">Switch to the Labs or Quiz tab above to practise interactively.</p></div>';
        return;
      }
      body.innerHTML = '';
      Array.prototype.forEach.call(pres, function (pre, i) {
        var meta = inferCodeBlockMeta(pre, i);
        var card = document.createElement('div');
        card.className = 'wb-item';

        var headRow = document.createElement('div');
        headRow.className = 'wb-item-head';
        var titleSpan = document.createElement('span');
        titleSpan.textContent = meta.title;
        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'stb-btn';
        copyBtn.style.height = '24px';
        copyBtn.style.padding = '0 8px';
        copyBtn.style.fontSize = '11.5px';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(meta.rawText).then(function () {
              copyBtn.textContent = '✓ Copied';
              setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1400);
            });
          }
        });
        headRow.appendChild(titleSpan);
        headRow.appendChild(copyBtn);

        var codePre = document.createElement('pre');
        codePre.className = 'code wb-code-pre';
        codePre.style.margin = '0';
        codePre.style.overflowX = 'auto';
        var codeNode = document.createElement('code');
        codeNode.innerHTML = meta.codeHtml;
        codePre.appendChild(codeNode);

        if (meta.isSpoiler) {
          var det = document.createElement('details');
          det.style.border = 'none';
          det.style.padding = '0';
          det.style.margin = '0';
          det.style.background = 'transparent';
          var sum = document.createElement('summary');
          sum.style.fontSize = '12.5px';
          sum.style.padding = '2px 0 8px';
          sum.textContent = '🔒 ' + meta.title + ' (Click to reveal solution)';
          det.appendChild(sum);
          det.appendChild(headRow);
          det.appendChild(codePre);
          card.appendChild(det);
        } else {
          card.appendChild(headRow);
          card.appendChild(codePre);
        }
        body.appendChild(card);
      });
    } else if (activeWbTab === 'labs') {
      var labs = activeSec.querySelectorAll('.lab');
      if (!labs || !labs.length) {
        body.innerHTML = '<div class="wb-item"><strong>No interactive lab on this stop.</strong><p style="margin:6px 0 0;color:var(--fs-muted)">Use the Code or Quiz tab to practise this stop.</p></div>';
        return;
      }
      body.innerHTML = '';
      if (document.body && document.body.classList && document.body.classList.contains('workbench-mode') && labs[0] && labs[0].parentNode) {
        dockElementsIntoWorkbench(labs, body, 'Lab');
      } else {
        var lhtml = [];
        Array.prototype.forEach.call(labs, function (lab, i) {
          var title = lab.getAttribute('data-title') || lab.getAttribute('data-w') || ('Lab ' + (i + 1));
          if (!lab.id) lab.id = 'wb-lab-target-' + i;
          lhtml.push('<div class="wb-item"><div style="font-weight:600;margin-bottom:6px;">' + escHtml(title) + '</div><a class="stb-btn" href="#' + lab.id + '">Jump to interactive lab →</a></div>');
        });
        body.innerHTML = lhtml.join('');
      }
    } else {
      var quizzes = activeSec.querySelectorAll('.quiz');
      if (!quizzes || !quizzes.length) {
        body.innerHTML = '<div class="wb-item"><strong>Quick Check</strong><p style="margin:6px 0 0;color:var(--fs-muted)">Trace the worked example on the left by hand, then mark this stop as understood.</p></div>';
        return;
      }
      body.innerHTML = '';
      if (document.body && document.body.classList && document.body.classList.contains('workbench-mode') && quizzes[0] && quizzes[0].parentNode) {
        dockElementsIntoWorkbench(quizzes, body, 'Quiz');
      } else {
        var qCount = activeSec.querySelectorAll('.quiz .q').length;
        var qz = quizzes[0];
        if (!qz.id) qz.id = 'wb-quiz-target';
        body.innerHTML = '<div class="wb-item"><div style="font-weight:600;margin-bottom:6px;">Stop Quiz (' + qCount + ' Questions)</div><a class="stb-btn" href="#' + qz.id + '">Scroll to Stop Quiz (' + qCount + ' Qs) →</a></div>';
      }
    }
  }

  function toggleWorkbench(force) {
    if (typeof document === 'undefined' || !document.body) return false;
    var next = typeof force === 'boolean' ? force : !document.body.classList.contains('workbench-mode');
    if (!next) {
      restoreDockedNodes();
    }
    document.body.classList.toggle('workbench-mode', next);
    var btn = document.getElementById('workbenchBtn');
    if (btn) {
      if (btn.classList) btn.classList.toggle('active', next);
      setAttrSafe(btn, 'aria-pressed', next ? 'true' : 'false');
    }
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('ada-wb-open', next ? '1' : '0');
    } catch (_) {}
    if (next) renderWorkbenchTab(activeWbTab, true);
    syncSidebarControlStates();
    return next;
  }

  /* ---------- Collapsible & Drag-Resizable Left (#rail) and Right (#workbenchDock / #onThisStop) Sidebars ---------- */
  function isOutlineCurrentlyVisible() {
    if (typeof document === 'undefined') return false;
    var ots = document.getElementById('onThisStop');
    if (!ots) return false;
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        return window.getComputedStyle(ots).display !== 'none';
      } catch (_) {}
    }
    var root = document.documentElement;
    return !(root && root.getAttribute && root.getAttribute('data-ots-collapsed') === '1');
  }

  function syncSidebarControlStates() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    var root = document.documentElement;
    var leftBtn = document.getElementById('leftRailToggleBtn');
    var rightBtn = document.getElementById('rightRailToggleBtn');
    var rail = document.getElementById('rail');

    var leftExpanded;
    if (isMobileViewport()) {
      leftExpanded = !!(rail && rail.classList && rail.classList.contains('open'));
    } else {
      leftExpanded = root.getAttribute('data-left-collapsed') !== '1';
    }
    if (leftBtn) {
      setAttrSafe(leftBtn, 'aria-expanded', leftExpanded ? 'true' : 'false');
      if (leftBtn.classList) leftBtn.classList.toggle('active', leftExpanded && !isMobileViewport());
      setAttrSafe(leftBtn, 'title', (leftExpanded ? 'Collapse' : 'Expand') + ' Study Map sidebar ([)');
    }

    var isWb = !!(document.body && document.body.classList && document.body.classList.contains('workbench-mode'));
    var rightExpanded = isWb || isOutlineCurrentlyVisible();
    if (rightBtn) {
      setAttrSafe(rightBtn, 'aria-expanded', rightExpanded ? 'true' : 'false');
      if (rightBtn.classList) rightBtn.classList.toggle('active', rightExpanded);
      setAttrSafe(rightBtn, 'title', (rightExpanded ? 'Collapse' : 'Expand') + ' Right Sidebar (])');
    }
  }

  function toggleLeftSidebar(forceOpen) {
    if (typeof document === 'undefined' || !document.documentElement) return false;
    var rail = document.getElementById('rail');
    var menuBtn = document.getElementById('menuBtn');
    if (isMobileViewport()) {
      var curMobileOpen = !!(rail && rail.classList && rail.classList.contains('open'));
      var nextMobile = typeof forceOpen === 'boolean' ? forceOpen : !curMobileOpen;
      if (rail && rail.classList) rail.classList.toggle('open', nextMobile);
      if (menuBtn) setAttrSafe(menuBtn, 'aria-expanded', nextMobile ? 'true' : 'false');
      syncSidebarControlStates();
      return nextMobile;
    }

    var root = document.documentElement;
    var isCollapsed = root.getAttribute('data-left-collapsed') === '1';
    var nextOpen = typeof forceOpen === 'boolean' ? forceOpen : isCollapsed;
    if (nextOpen) {
      removeAttrSafe(root, 'data-left-collapsed');
      try { localStorage.setItem('ada-left-collapsed', '0'); } catch (_) {}
    } else {
      setAttrSafe(root, 'data-left-collapsed', '1');
      try { localStorage.setItem('ada-left-collapsed', '1'); } catch (_) {}
    }
    syncSidebarControlStates();
    return nextOpen;
  }

  function toggleRightSidebar(forceOpen) {
    if (typeof document === 'undefined' || !document.documentElement || !document.body) return false;
    var root = document.documentElement;
    var activeRoute = (document.body.dataset && document.body.dataset.activeRoute) || 'hub';
    var isHubOrLadder = (activeRoute === 'hub' || activeRoute === 'index' || activeRoute === 'ladder');
    var isWb = document.body.classList && document.body.classList.contains('workbench-mode');

    if (isHubOrLadder) {
      return toggleWorkbench(forceOpen);
    }

    if (isWb) {
      var wantOpenFromWb = typeof forceOpen === 'boolean' ? forceOpen : false;
      if (!wantOpenFromWb) {
        setAttrSafe(root, 'data-ots-collapsed', '1');
        try { localStorage.setItem('ada-ots-collapsed', '1'); } catch (_) {}
        toggleWorkbench(false);
        return false;
      }
      return true;
    }

    var curVisible = isOutlineCurrentlyVisible();
    var nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !curVisible;
    setAttrSafe(root, 'data-ots-collapsed', nextOpen ? '0' : '1');
    try { localStorage.setItem('ada-ots-collapsed', nextOpen ? '0' : '1'); } catch (_) {}
    syncSidebarControlStates();
    return nextOpen;
  }

  var WB_PRESETS = ['36vw', '46vw', '58vw'];
  function cycleWorkbenchWidth() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    var root = document.documentElement;
    var cur = '';
    try { cur = localStorage.getItem('ada-wb-w') || ''; } catch (_) {}
    var idx = WB_PRESETS.indexOf(cur);
    var next = WB_PRESETS[(idx + 1) % WB_PRESETS.length];
    setCssVar(root, '--user-wb-w', next);
    try { localStorage.setItem('ada-wb-w', next); } catch (_) {}
  }

  function initResizableAndCollapsibleSidebars() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    var root = document.documentElement;
    var shell = document.querySelector && document.querySelector('.shell');

    // Inject clean inline collapse button inside #rail .rail-head
    var railHead = document.querySelector && document.querySelector('#rail .rail-head');
    if (railHead && !document.getElementById('railCollapseBtn')) {
      var rcBtn = document.createElement('button');
      rcBtn.type = 'button';
      rcBtn.id = 'railCollapseBtn';
      rcBtn.className = 'rail-collapse-btn';
      rcBtn.textContent = '«';
      setAttrSafe(rcBtn, 'title', 'Collapse Study Map ([)');
      setAttrSafe(rcBtn, 'aria-label', 'Collapse Study Map sidebar');
      rcBtn.addEventListener('click', function () {
        toggleLeftSidebar(false);
      });
      railHead.appendChild(rcBtn);
    }

    var leftBtn = document.getElementById('leftRailToggleBtn');
    if (leftBtn && leftBtn.addEventListener) {
      leftBtn.addEventListener('click', function (e) {
        if (isMobileViewport() && e && typeof e.stopPropagation === 'function') {
          e.stopPropagation();
        }
        toggleLeftSidebar();
      });
    }

    var rightBtn = document.getElementById('rightRailToggleBtn');
    if (rightBtn && rightBtn.addEventListener) {
      rightBtn.addEventListener('click', function () {
        toggleRightSidebar();
      });
    }

    var otsCollapseBtn = document.getElementById('otsCollapseBtn');
    if (otsCollapseBtn && otsCollapseBtn.addEventListener) {
      otsCollapseBtn.addEventListener('click', function () {
        toggleRightSidebar(false);
      });
    }

    var wbCycleBtn = document.getElementById('wbWidthCycleBtn');
    if (wbCycleBtn && wbCycleBtn.addEventListener) {
      wbCycleBtn.addEventListener('click', cycleWorkbenchWidth);
    }

    // Left Sidebar Drag Resizer (#leftRailResizer)
    var leftResizer = document.getElementById('leftRailResizer');
    if (leftResizer && leftResizer.addEventListener) {
      setAttrSafe(leftResizer, 'aria-valuemin', '180');
      setAttrSafe(leftResizer, 'aria-valuemax', '420');

      leftResizer.addEventListener('pointerdown', function (e) {
        if (e.button && e.button !== 0) return;
        e.preventDefault();
        if (leftResizer.setPointerCapture && e.pointerId != null) {
          try { leftResizer.setPointerCapture(e.pointerId); } catch (_) {}
        }
        leftResizer.classList.add('is-dragging');
        root.classList.add('is-resizing-panels');
        var shellLeft = shell && shell.getBoundingClientRect ? shell.getBoundingClientRect().left : 0;

        function onMove(ev) {
          var maxW = Math.min(420, Math.floor((window.innerWidth || 1280) * 0.34));
          var w = Math.round(Math.max(180, Math.min(maxW, ev.clientX - shellLeft)));
          setCssVar(root, '--user-left-rail-w', w + 'px');
          setAttrSafe(leftResizer, 'aria-valuenow', w);
          try { localStorage.setItem('ada-left-rail-w', String(w)); } catch (_) {}
        }

        function onUp() {
          leftResizer.classList.remove('is-dragging');
          root.classList.remove('is-resizing-panels');
          leftResizer.removeEventListener('pointermove', onMove);
          leftResizer.removeEventListener('pointerup', onUp);
          leftResizer.removeEventListener('pointercancel', onUp);
        }

        leftResizer.addEventListener('pointermove', onMove);
        leftResizer.addEventListener('pointerup', onUp);
        leftResizer.addEventListener('pointercancel', onUp);
      });

      leftResizer.addEventListener('dblclick', function () {
        removeCssVar(root, '--user-left-rail-w');
        try { localStorage.removeItem('ada-left-rail-w'); } catch (_) {}
      });

      leftResizer.addEventListener('keydown', function (e) {
        var railEl = document.getElementById('rail');
        var curW = (railEl && railEl.getBoundingClientRect && Math.round(railEl.getBoundingClientRect().width)) || 264;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          var nextW = Math.max(180, Math.min(420, curW + (e.key === 'ArrowRight' ? 16 : -16)));
          setCssVar(root, '--user-left-rail-w', nextW + 'px');
          setAttrSafe(leftResizer, 'aria-valuenow', nextW);
          try { localStorage.setItem('ada-left-rail-w', String(nextW)); } catch (_) {}
        } else if (e.key === 'Enter') {
          e.preventDefault();
          removeCssVar(root, '--user-left-rail-w');
          try { localStorage.removeItem('ada-left-rail-w'); } catch (_) {}
        }
      });
    }

    // Right Sidebar Drag Resizer (#rightRailResizer) — resizes #workbenchDock OR #onThisStop
    var rightResizer = document.getElementById('rightRailResizer');
    if (rightResizer && rightResizer.addEventListener) {
      rightResizer.addEventListener('pointerdown', function (e) {
        if (e.button && e.button !== 0) return;
        e.preventDefault();
        if (rightResizer.setPointerCapture && e.pointerId != null) {
          try { rightResizer.setPointerCapture(e.pointerId); } catch (_) {}
        }
        rightResizer.classList.add('is-dragging');
        root.classList.add('is-resizing-panels');
        var shellRight = shell && shell.getBoundingClientRect
          ? shell.getBoundingClientRect().right
          : (window.innerWidth || 1280);
        var isWb = document.body && document.body.classList && document.body.classList.contains('workbench-mode');

        function onMove(ev) {
          var rawW = Math.round(shellRight - ev.clientX);
          if (isWb) {
            var maxWb = Math.min(1080, Math.floor((window.innerWidth || 1280) * 0.64));
            var wWb = Math.max(320, Math.min(maxWb, rawW));
            setCssVar(root, '--user-wb-w', wWb + 'px');
            setAttrSafe(rightResizer, 'aria-valuenow', wWb);
            try { localStorage.setItem('ada-wb-w', wWb + 'px'); } catch (_) {}
          } else {
            var maxOts = Math.min(380, Math.floor((window.innerWidth || 1280) * 0.30));
            var wOts = Math.max(200, Math.min(maxOts, rawW));
            setCssVar(root, '--user-ots-w', wOts + 'px');
            setAttrSafe(rightResizer, 'aria-valuenow', wOts);
            try { localStorage.setItem('ada-ots-w', String(wOts)); } catch (_) {}
          }
        }

        function onUp() {
          rightResizer.classList.remove('is-dragging');
          root.classList.remove('is-resizing-panels');
          rightResizer.removeEventListener('pointermove', onMove);
          rightResizer.removeEventListener('pointerup', onUp);
          rightResizer.removeEventListener('pointercancel', onUp);
        }

        rightResizer.addEventListener('pointermove', onMove);
        rightResizer.addEventListener('pointerup', onUp);
        rightResizer.addEventListener('pointercancel', onUp);
      });

      rightResizer.addEventListener('dblclick', function () {
        var isWb = document.body && document.body.classList && document.body.classList.contains('workbench-mode');
        if (isWb) {
          removeCssVar(root, '--user-wb-w');
          try { localStorage.removeItem('ada-wb-w'); } catch (_) {}
        } else {
          removeCssVar(root, '--user-ots-w');
          try { localStorage.removeItem('ada-ots-w'); } catch (_) {}
        }
      });

      rightResizer.addEventListener('keydown', function (e) {
        var isWb = document.body && document.body.classList && document.body.classList.contains('workbench-mode');
        var pane = document.getElementById(isWb ? 'workbenchDock' : 'onThisStop');
        var curW = (pane && pane.getBoundingClientRect && Math.round(pane.getBoundingClientRect().width)) || (isWb ? 520 : 252);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          var delta = e.key === 'ArrowLeft' ? 20 : -20; // Moving divider left widens right pane
          if (isWb) {
            var nextWb = Math.max(320, Math.min(1040, curW + delta));
            setCssVar(root, '--user-wb-w', nextWb + 'px');
            try { localStorage.setItem('ada-wb-w', nextWb + 'px'); } catch (_) {}
          } else {
            var nextOts = Math.max(200, Math.min(380, curW + delta));
            setCssVar(root, '--user-ots-w', nextOts + 'px');
            try { localStorage.setItem('ada-ots-w', String(nextOts)); } catch (_) {}
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (isWb) {
            removeCssVar(root, '--user-wb-w');
            try { localStorage.removeItem('ada-wb-w'); } catch (_) {}
          } else {
            removeCssVar(root, '--user-ots-w');
            try { localStorage.removeItem('ada-ots-w'); } catch (_) {}
          }
        }
      });
    }

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('resize', syncSidebarControlStates, { passive: true });
    }
    syncSidebarControlStates();
  }

  function attachDialogLightDismiss(dialog) {
    if (!dialog) return;
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', function (event) {
        if (event.target !== dialog) return;
        var rect = dialog.getBoundingClientRect();
        var isDialogContent = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (isDialogContent) return;
        dialog.close();
      });
    }
  }

  /* ---------- Right Rail (#onThisStop): Scroll-Spy, Top Done Toggle & Stop Ladder Links ---------- */
  var tocObserver = null;

  function populateOnThisStop() {
    if (typeof document === 'undefined') return;
    var rail = document.getElementById('onThisStop');
    if (!rail) return;
    var activeSec = getActiveStageSection();
    if (!activeSec) return;

    var items = buildStopTocData(activeSec);
    var listEl = document.getElementById('onThisStopList');
    if (listEl) {
      if (!items.length) {
        listEl.innerHTML = '<li><a class="toc-link active" href="#' + activeSec.id + '">Overview</a></li>';
      } else {
        listEl.innerHTML = items.map(function (it, idx) {
          return '<li><a class="toc-link' + (idx === 0 ? ' active' : '') + '" data-toc-id="' + escHtml(it.id) + '" href="#' + escHtml(it.id) + '">' + escHtml(it.label) + '</a></li>';
        }).join('');
      }

      if (listEl.addEventListener) {
        listEl.addEventListener('click', function (e) {
          var a = e.target && e.target.closest ? e.target.closest('a.toc-link') : null;
          if (!a) return;
          Array.prototype.forEach.call(listEl.querySelectorAll('a.toc-link'), function (lnk) {
            lnk.classList.toggle('active', lnk === a);
          });
        });
      }

      // Attach IntersectionObserver scroll-spy for #onThisStopList
      if (typeof IntersectionObserver !== 'undefined' && items.length > 1) {
        if (tocObserver) tocObserver.disconnect();
        tocObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting && en.target && en.target.id) {
              var links = listEl.querySelectorAll('a.toc-link');
              Array.prototype.forEach.call(links, function (lnk) {
                var match = lnk.getAttribute('href') === '#' + en.target.id;
                lnk.classList.toggle('active', match);
              });
            }
          });
        }, { rootMargin: '-72px 0px -68% 0px', threshold: 0 });

        items.forEach(function (it) {
          var targetNode = document.getElementById(it.id);
          if (targetNode) tocObserver.observe(targetNode);
        });
      }
    }

    // Sync top "Mark Stop Understood" button in #onThisStop
    var otsDoneBtn = document.getElementById('otsDoneBtn');
    var inlineDoneBtn = activeSec.querySelector ? activeSec.querySelector('.done-btn') : null;
    if (otsDoneBtn) {
      if (inlineDoneBtn) {
        var syncDoneState = function () {
          var isOn = inlineDoneBtn.classList && inlineDoneBtn.classList.contains('on');
          otsDoneBtn.classList.toggle('active', isOn);
          otsDoneBtn.textContent = isOn ? '✓ Stop Understood' : '○ Mark Stop Understood';
        };
        syncDoneState();
        otsDoneBtn.onclick = function () {
          inlineDoneBtn.click();
          syncDoneState();
        };
        if (document.addEventListener) {
          document.addEventListener('click', function (ev) {
            if (ev.target && ev.target.classList && ev.target.classList.contains('done-btn')) {
              setTimeout(syncDoneState, 10);
            }
          });
        }
      } else {
        otsDoneBtn.style.display = 'none';
      }
    }

    // Populate related Ladder problems for this stop
    var otsLadBox = document.getElementById('otsLadderList');
    if (otsLadBox) {
      var catItem = CATALOG_BY_ID[activeSec.id];
      var ladTopic = catItem && catItem.ladTopic ? catItem.ladTopic : '';
      var ladder = getLadderArray().filter(function (p) { return p.topic === ladTopic; }).slice(0, 5);
      var ctx = detectPageContext();
      if (ladder.length) {
        otsLadBox.innerHTML = ladder.map(function (p) {
          var cleanQ = (p.t || '').replace(/^(CF\s+\S+\s+|CSES\s+|\d+\.\s+)/i, '').trim() || p.t;
          var href = resolveInternalHref('#ladder', ctx) + '?q=' + encodeURIComponent(cleanQ);
          return '<a class="stb-btn" style="justify-content:space-between;font-size:11.5px;height:28px;" href="' + href + '">' +
            '<span style="overflow:hidden;text-overflow:ellipsis;">' + escHtml(p.t) + '</span>' +
            '<span style="color:var(--fs-muted);font-family:var(--f-mono);">' + escHtml(p.src || 'LC') + '</span></a>';
        }).join('');
      } else {
        otsLadBox.innerHTML = '';
      }
    }
  }

  /* ---- v8: "Today's 10 minutes" card on the Hub (selection logic lives in srs.js, unit-tested) ---- */
  function renderTodayCard() {
    var body = document.getElementById('hubToday') && document.getElementById('hubTodayBody');
    if (!body || !window.ADA_SRS || typeof QUIZ === 'undefined') return;
    var S = window.ADA_SRS, now = Date.now();
    function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (_) { return d; } }
    var deck = load('ada-deck', {}), solved = load('ada-ladder-v2', {});
    function hasQ(k) { return Object.prototype.hasOwnProperty.call(QUIZ, k) && Array.isArray(QUIZ[k]); }
    function qOf(id) { var p = String(id).split(':'); return p[0] === 'q' && p[1] !== 'extra' && hasQ(p[1]) ? QUIZ[p[1]][+p[2]] || null : null; }
    var part = S.partition(deck, now, function (id) { return !!qOf(id) || /^[bg]:\d+$/.test(id); });
    var dueQ = part.due.filter(qOf);
    var weak = {}; Object.keys(deck).forEach(function (id) { var p = id.split(':'); if (p[0] === 'q' && hasQ(p[1])) weak[p[1]] = 1; });
    var keys = Object.keys(weak).length ? Object.keys(weak) : Object.keys(QUIZ).filter(function (k) { return /^s\d+$/.test(k) && hasQ(k); });
    var pool = [];
    keys.forEach(function (k) { QUIZ[k].forEach(function (q, i) { pool.push({ id: 'q:' + k + ':' + i, topic: k }); }); });
    var ladder = getLadderArray().filter(function (p) { return p && /^https:\/\//.test(p.u || ''); });
    var pick = S.pickToday({ now: now, dueIds: dueQ, quizPool: pool, ladder: ladder, solved: solved });

    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function saveDeck(id, ok) {
      var d = load('ada-deck', {}), nx = ok ? S.correct(d[id], Date.now()) : S.miss(d[id], Date.now());
      if (nx) d[id] = nx; else delete d[id];
      try { localStorage.setItem('ada-deck', JSON.stringify(d)); } catch (_) {}
    }
    body.textContent = '';
    var lede = el('p', 'hub-kpi-sub', part.due.length + ' mistake' + (part.due.length === 1 ? '' : 's') + ' due now. A short mixed set, chosen fresh each day' + (Object.keys(weak).length ? ' from the topics you missed.' : ' from the stop quizzes.'));
    body.appendChild(lede);
    pick.questions.concat(pick.mistakes.filter(qOf)).forEach(function (id, n) {
      var q = qOf(id); if (!q) return;
      var box = el('div', 'hub-today-q'); var fb = el('div', 'hub-kpi-sub'); fb.setAttribute('role', 'status');
      box.appendChild(el('p', '', (n + 1) + '. ' + q.q));
      var opts = el('div', 'hub-today-opts'); var answered = false;
      q.o.forEach(function (t, oi) {
        var b = el('button', 'stb-btn', t); b.type = 'button';
        b.addEventListener('click', function () {
          if (answered) return; answered = true; fb.tabIndex = -1;
          var ok = oi === q.a; b.classList.add(ok ? 'ok' : 'no');
          fb.textContent = (ok ? 'Correct. ' : 'Not quite. ') + (q.why || '');
          if (!ok) saveDeck(id, false); else if (deck[id] && S.isDue(deck[id], Date.now())) saveDeck(id, true);
          Array.prototype.forEach.call(opts.children, function (x) { x.setAttribute('aria-disabled', 'true'); });
          try { fb.focus(); } catch (_) {}
          refreshHubKpiOnly();
        });
        opts.appendChild(b);
      });
      box.appendChild(opts); box.appendChild(fb); body.appendChild(box);
    });
    var row = el('div', 'hub-today-row');
    if (part.due.length) { var a = el('a', 'stb-btn primary', 'Practise due mistakes (' + part.due.length + ')'); a.href = 'exam/mistakes.html'; row.appendChild(a); }
    if (pick.problem) { var l = el('a', 'stb-btn', 'Exam-rung problem: ' + String(pick.problem.t).replace(/^\d+\.\s+/, '')); l.href = pick.problem.u; l.target = '_blank'; l.rel = 'noopener'; row.appendChild(l); }
    body.appendChild(row);
  }
  function refreshHubKpiOnly() {
    var deckEl = document.getElementById('hubKpiDeck'); if (!deckEl) return;
    try { var d = JSON.parse(localStorage.getItem('ada-deck') || '{}'); deckEl.textContent = String(d && typeof d === 'object' ? Object.keys(d).length : 0); } catch (_) {}
  }

  function refreshHubMetrics() {
    if (typeof document === 'undefined') return;
    var doneEl = document.getElementById('hubKpiStops');
    var ladEl = document.getElementById('hubKpiLadder');
    var deckEl = document.getElementById('hubKpiDeck');
    var syncEl = document.getElementById('hubKpiSync');

    try {
      var done = JSON.parse(localStorage.getItem('ada-done') || '[]');
      var doneSet = new Set(Array.isArray(done) ? done : []);
      var stopDone = Array.isArray(done) ? done.filter(function (k) { return /^(ch|b)\d+$/.test(k); }).length : 0;
      if (doneEl) doneEl.textContent = stopDone + ' / 29';

      var lad = JSON.parse(localStorage.getItem('ada-ladder-v2') || '{}');
      var ladCount = lad && typeof lad === 'object' ? Object.keys(lad).length : 0;
      if (ladEl) ladEl.textContent = ladCount + ' / 380';

      var deck = JSON.parse(localStorage.getItem('ada-deck') || '{}');
      var deckCount = deck && typeof deck === 'object' ? Object.keys(deck).length : 0;
      if (deckEl) deckEl.textContent = String(deckCount);

      if (syncEl && window.ADAStore) {
        var st = window.ADAStore.lastExportStatus();
        syncEl.textContent = st.never ? 'Not exported' : (st.days === 0 ? 'Today' : st.days + 'd ago');
      }

      // Highlight completed .hub-stop-pill items on hub.html
      if (document.querySelectorAll) {
        var pills = document.querySelectorAll('.hub-stop-pill[href^="stops/"]');
        Array.prototype.forEach.call(pills, function (pill) {
          var m = (pill.getAttribute('href') || '').match(/stops\/([^.]+)\.html/);
          if (m && doneSet.has(m[1])) {
            pill.classList.add('done');
          } else {
            pill.classList.remove('done');
          }
        });

        // Update Resume Last Stop CTA on hub.html
        var resumeBtn = document.getElementById('hubResumeBtn');
        var lastStop = localStorage.getItem('ada-last-stop');
        if (resumeBtn && lastStop && CATALOG_BY_ID[lastStop]) {
          var meta = CATALOG_BY_ID[lastStop];
          resumeBtn.setAttribute('href', 'stops/' + lastStop + '.html');
          resumeBtn.textContent = 'Resume Stop ' + meta.num + ': ' + meta.title + ' →';
        }
      }
    } catch (_) {}
  }

  // Prepend the "Command Hub" card to the Study map and put the map's scroll where the reader left it.
  // Called by the inline route script right after the nav is built (so it happens before the first
  // paint where possible) and again at DOMContentLoaded; only the first call does anything.
  var railPrepared = false;
  function prepareStudyMapRail() {
    if (railPrepared || typeof document === 'undefined' || !document.body) return;
    var navLines = document.getElementById('navLines');
    if (!navLines || !navLines.querySelector || !navLines.querySelector('a')) return; // nav not built yet
    railPrepared = true;
    var ctx = detectPageContext();
    var activeRoute = (document.body.dataset && document.body.dataset.activeRoute) || 'hub';

    if (!navLines.querySelector('[data-id="hub"]')) {
      var hubLink = document.createElement('a');
      var isHubActive = (activeRoute === 'hub' || activeRoute === 'index');
      hubLink.href = resolveInternalHref('#hub', ctx);
      setAttrSafe(hubLink, 'data-id', 'hub');
      hubLink.className = 'hub-nav-card' + (isHubActive ? ' active' : '');
      hubLink.innerHTML = '<span aria-hidden="true">🗺️</span><span>Command Hub (Overview)</span>';
      if (navLines.firstChild) navLines.insertBefore(hubLink, navLines.firstChild);
      else navLines.appendChild(hubLink);
    }

    // Restore the scroll position from the page the reader came from, and only move the map when
    // the active stop would otherwise be out of view (no jump to re-centre on every page).
    var rail = document.getElementById('rail');
    if (rail && rail.querySelector) {
      var savedRail = null;
      try { savedRail = sessionStorage.getItem('ada-rail-scroll'); } catch (_) {}
      if (savedRail !== null && !isNaN(+savedRail)) rail.scrollTop = +savedRail;
      var activeNav = rail.querySelector('#navLines a.active');
      if (activeNav && activeNav.getBoundingClientRect && activeRoute !== 'hub' && activeRoute !== 'index') {
        var railBox = rail.getBoundingClientRect();
        var navBox = activeNav.getBoundingClientRect();
        if (railBox.height > 0 && (navBox.top < railBox.top + 48 || navBox.bottom > railBox.bottom - 16)) {
          rail.scrollTop += (navBox.top - railBox.top) - railBox.height / 2 + navBox.height / 2;
        }
      }
      var saveRailScroll = function () {
        try { sessionStorage.setItem('ada-rail-scroll', String(Math.round(rail.scrollTop))); } catch (_) {}
      };
      rail.addEventListener('click', saveRailScroll, true);
      if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', saveRailScroll);
    }
  }

  function enhanceNavigationAndSearch() {
    if (typeof document === 'undefined' || !document.body) return;
    var ctx = detectPageContext();
    var activeRoute = (document.body.dataset && document.body.dataset.activeRoute) || 'hub';

    // Track last visited stop for Hub Resume button
    if (ctx === 'stop' && /^(ch|b)\d+$/.test(activeRoute)) {
      try { localStorage.setItem('ada-last-stop', activeRoute); } catch (_) {}
    }

    // 1. Command Hub card + Study map scroll position (usually already done by the inline route script)
    prepareStudyMapRail();

    // 2. Rewrite runtime SVG #mapDots links on hub.html
    if (document.querySelectorAll) {
      var mapLinks = document.querySelectorAll('#mapDots a[href^="#"]');
      Array.prototype.forEach.call(mapLinks, function (a) {
        var raw = a.getAttribute('href');
        if (raw) a.setAttribute('href', resolveInternalHref(raw, ctx));
      });
    }

    // 3. Global delegated click interceptor for any runtime <a href="#..."> pointing to offstage stops/exams
    if (document.addEventListener) {
      document.addEventListener('click', function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
        if (!a) return;
        var raw = a.getAttribute('href');
        if (!raw || raw === '#') return;
        var targetId = raw.slice(1);
        var stage = document.getElementById('activeStopStage');
        var targetEl = document.getElementById(targetId);
        if (targetEl && stage && stage.contains && stage.contains(targetEl)) {
          return;
        }
        var mapped = resolveInternalHref(raw, ctx);
        if (mapped && mapped.charAt(0) !== '#') {
          e.preventDefault();
          beginNavFeedback(a);
          location.href = mapped;
        }
      });
    }

    // 4. Prevent legacy #searchIn from hiding #activeStopStage on multi-page views and show cross-page matches
    var searchIn = document.getElementById('searchIn');
    var searchMsg = document.getElementById('searchMsg');
    if (searchIn && searchIn.addEventListener) {
      searchIn.addEventListener('input', function () {
        var activeSec = getActiveStageSection();
        if (activeSec) activeSec.hidden = false;
        var intro = document.getElementById('commandHubView');
        if (intro) intro.hidden = false;
        var term = (searchIn.value || '').trim();
        if (term && searchMsg) {
          var hits = searchCorpus(term, ctx).slice(0, 4);
          if (hits.length) {
            searchMsg.innerHTML = hits.map(function (h) {
              return '<a href="' + h.href + '" style="display:block;padding:3px 0;font-size:12.5px;text-decoration:none;">→ <strong>[' + escHtml(h.badge) + ']</strong> ' + escHtml(h.title) + '</a>';
            }).join('');
          }
        }
      });
      searchIn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && (searchIn.value || '').trim()) {
          e.preventDefault();
          var cmdBtn = document.getElementById('cmdSearchBtn');
          var cmdInput = document.getElementById('cmdSearchInput');
          if (cmdInput) cmdInput.value = searchIn.value.trim();
          if (cmdBtn) cmdBtn.click();
        }
      });
    }

    // 5. Support ?q= query parameter on ladder.html
    if (activeRoute === 'ladder' && typeof location !== 'undefined') {
      var ladLab = document.querySelector('.lab[data-w="ladder2"]');
      var qInput = ladLab && ladLab.querySelector ? ladLab.querySelector('input[type="search"]') : null;
      if (qInput && location.search) {
        try {
          var params = new URLSearchParams(location.search);
          var qParam = params.get('q');
          if (qParam) {
            qInput.value = qParam;
            qInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
        } catch (_) {}
      }
    }

    // 6. Keep #onThisStop outline synchronized when Quick Review (#quickBtn) is toggled
    var quickBtn = document.getElementById('quickBtn');
    if (quickBtn && quickBtn.addEventListener) {
      quickBtn.addEventListener('click', function () {
        setTimeout(populateOnThisStop, 10);
      });
    }

    // 7. Floating Back-to-Top button (#backToTopBtn)
    var backToTopBtn = document.getElementById('backToTopBtn');
    if (backToTopBtn && typeof window !== 'undefined' && window.addEventListener) {
      var updateBackToTop = function () {
        backToTopBtn.hidden = !((window.scrollY || window.pageYOffset || 0) > 480);
      };
      window.addEventListener('scroll', updateBackToTop, { passive: true });
      updateBackToTop();
      backToTopBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  // ---------- Navigation feedback ----------
  // Every stop is its own page, so a click waits on the network. Show that it registered at once
  // (progress bar + pending link), warm the next page on hover/touch, and clear the state when the
  // browser restores a page from the back/forward cache so nothing is left looking stuck.
  var navPendingLink = null;
  var navPendingTimer = 0;

  function clearNavFeedback() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    clearTimeout(navPendingTimer);
    document.documentElement.classList.remove('nav-pending');
    if (navPendingLink && navPendingLink.classList) navPendingLink.classList.remove('is-pending');
    navPendingLink = null;
    var bar = document.getElementById('navProgress');
    if (bar) bar.className = '';
  }

  function beginNavFeedback(link) {
    if (typeof document === 'undefined' || !document.body) return;
    clearNavFeedback();
    var bar = document.getElementById('navProgress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'navProgress';
      setAttrSafe(bar, 'aria-hidden', 'true');
      // Inside the top bar: it has a view-transition-name, which paints it above page-level fixed layers.
      (document.getElementById('siteTopBar') || document.body).appendChild(bar);
    }
    void bar.offsetWidth; // restart the animation on repeated clicks
    bar.className = 'is-active';
    document.documentElement.classList.add('nav-pending');
    if (link && link.classList) {
      link.classList.add('is-pending');
      navPendingLink = link;
    }
    // If the browser never leaves (user pressed Stop, download, offline error page), do not stay "loading".
    navPendingTimer = setTimeout(clearNavFeedback, 12000);
  }

  function internalPageUrl(a) {
    var raw = a && a.getAttribute ? a.getAttribute('href') : '';
    if (!raw || raw.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(raw)) return null;
    var url;
    try { url = new URL(raw, location.href); } catch (_) { return null; }
    if (url.origin !== location.origin) return null;
    if (url.pathname === location.pathname && url.search === location.search) return null; // same page, maybe a #hash
    return url;
  }

  function initNavFeedback() {
    if (typeof document === 'undefined' || !document.addEventListener) return;

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var target = a.getAttribute('target');
      if ((target && target !== '_self') || a.hasAttribute('download')) return;
      if (internalPageUrl(a)) beginNavFeedback(a);
    });

    var prefetched = {};
    var saveData = typeof navigator !== 'undefined' && !!(navigator.connection && navigator.connection.saveData);
    function warm(e) {
      if (saveData) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      var url = internalPageUrl(a);
      if (!url || !/(\.html|\/)$/.test(url.pathname) || prefetched[url.pathname]) return;
      prefetched[url.pathname] = true;
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = url.pathname;
      document.head.appendChild(l);
    }
    document.addEventListener('pointerover', warm, { passive: true });
    document.addEventListener('touchstart', warm, { passive: true });
    document.addEventListener('focusin', warm);

    if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pageshow', clearNavFeedback);
  }

  function initDomBindings() {
    if (typeof document === 'undefined') return;
    initNavFeedback();
    populateOnThisStop();
    refreshHubMetrics(); try { renderTodayCard(); } catch (_) {}
    enhanceNavigationAndSearch();
    syncThemeControls();
    initResizableAndCollapsibleSidebars();

    // Prime Workbench tab counts even when Workbench starts closed
    var dock = document.getElementById('workbenchDock');
    var activeSec = getActiveStageSection();
    if (dock) {
      var secGroup = (activeSec && activeSec.getAttribute && activeSec.getAttribute('data-group')) || 'found';
      setAttrSafe(dock, 'data-group', secGroup);
      updateWorkbenchTabBadges(dock, getStopWorkbenchCounts(activeSec), !!activeSec);
    }

    // Restore Workbench split state if kept open in sessionStorage
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('ada-wb-open') === '1') {
        toggleWorkbench(true);
      }
    } catch (_) {}

    var wbBtn = document.getElementById('workbenchBtn');
    if (wbBtn) {
      wbBtn.addEventListener('click', function () {
        toggleWorkbench();
      });
    }

    var wbCloseBtn = document.getElementById('workbenchCloseBtn');
    if (wbCloseBtn) {
      wbCloseBtn.addEventListener('click', function () {
        toggleWorkbench(false);
      });
    }

    var topThemeBtn = document.getElementById('topThemeBtn');
    if (topThemeBtn) {
      topThemeBtn.addEventListener('click', function () {
        var next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
        setThemeExplicit(next);
      });
    }

    var railThemeBtn = document.getElementById('themeBtn');
    if (railThemeBtn && railThemeBtn.addEventListener) {
      railThemeBtn.addEventListener('click', function () {
        setTimeout(syncThemeControls, 0);
      });
    }

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      var mqDark = window.matchMedia('(prefers-color-scheme: dark)');
      if (mqDark && mqDark.addEventListener) {
        mqDark.addEventListener('change', syncThemeControls);
      }
    }

    if (dock && dock.querySelectorAll) {
      Array.prototype.forEach.call(dock.querySelectorAll('.wb-tab'), function (tabBtn) {
        tabBtn.addEventListener('click', function () {
          renderWorkbenchTab(tabBtn.dataset.wbTab, false);
        });
      });
    }

    var cmdDlg = document.getElementById('cmdPaletteDialog');
    var cmdBtn = document.getElementById('cmdSearchBtn');
    var cmdInput = document.getElementById('cmdSearchInput');
    var cmdResults = document.getElementById('cmdSearchResults');
    attachDialogLightDismiss(cmdDlg);

    function renderSearch(q) {
      if (!cmdResults) return;
      var hits = searchCorpus(q || 'Graph');
      if (!hits.length) {
        cmdResults.innerHTML = '<div style="padding:10px;color:var(--fs-muted);font-size:13px;">No matching stops or Ladder problems found.</div>';
        return;
      }
      cmdResults.innerHTML = hits.slice(0, 18).map(function (h) {
        return '<a class="cmd-item" href="' + h.href + '"><span><strong>[' + escHtml(h.badge) + ']</strong> ' + escHtml(h.title) + '</span><span style="font-size:11.5px;color:var(--fs-muted);white-space:nowrap;">' + escHtml(h.sub) + '</span></a>';
      }).join('');
    }

    if (cmdBtn && cmdDlg) {
      cmdBtn.addEventListener('click', function () {
        if (typeof cmdDlg.showModal === 'function') cmdDlg.showModal();
        else cmdDlg.setAttribute('open', 'open');
        renderSearch(cmdInput ? cmdInput.value : '');
        if (cmdInput && cmdInput.focus) cmdInput.focus();
      });
    }
    if (cmdInput) {
      cmdInput.addEventListener('input', function () {
        renderSearch(cmdInput.value);
      });
    }

    var expDlg = document.getElementById('exportImportDialog');
    var expBtn = document.getElementById('exportImportBtn');
    var dlBtn = document.getElementById('downloadExportBtn');
    var applyBtn = document.getElementById('applyImportBtn');
    var importArea = document.getElementById('importJsonTextarea');
    var importMsg = document.getElementById('importFeedbackMsg');
    attachDialogLightDismiss(expDlg);

    if (expBtn && expDlg) {
      expBtn.addEventListener('click', function () {
        if (typeof expDlg.showModal === 'function') expDlg.showModal();
        else expDlg.setAttribute('open', 'open');
      });
    }
    if (dlBtn && window.ADAStore) {
      dlBtn.addEventListener('click', function () {
        var p = window.ADAStore.downloadExport();
        if (importArea) importArea.value = JSON.stringify(p, null, 2);
        if (importMsg) importMsg.textContent = 'Exported current progress JSON.';
        refreshHubMetrics(); try { renderTodayCard(); } catch (_) {}
      });
    }
    if (applyBtn && window.ADAStore) {
      applyBtn.addEventListener('click', function () {
        var raw = importArea ? importArea.value : '';
        var res = window.ADAStore.validateImport(raw);
        if (!res.ok) {
          if (importMsg) importMsg.textContent = res.error;
          return;
        }
        var sum = res.summary;
        window.ADAStore.mergeImport(res.payload);
        if (importMsg) {
          importMsg.textContent = 'Merged successfully (+' + sum.newStops + ' stops, +' + sum.newProblems + ' Ladder solves, +' + sum.newMistakes + ' mistakes' + (sum.newSandbox ? ', +' + sum.newSandbox + ' sandbox entries' : '') + ').';
        }
        refreshHubMetrics(); try { renderTodayCard(); } catch (_) {}
      });
    }

    // Listen for live progress changes & global keyboard shortcuts
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('ada-ladder-change', refreshHubMetrics);
      window.addEventListener('ada-store-imported', refreshHubMetrics);
      window.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
          e.preventDefault();
          if (cmdBtn) cmdBtn.click();
          return;
        }
        var t = e.target;
        var tag = t && t.tagName ? t.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
        if ((cmdDlg && cmdDlg.open) || (expDlg && expDlg.open)) return;

        if (e.altKey && !e.metaKey && !e.ctrlKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          var pagerLinks = document.querySelectorAll && document.querySelectorAll('.stop-pager a');
          if (pagerLinks && pagerLinks.length) {
            var targetLink = e.key === 'ArrowLeft' ? pagerLinks[0] : pagerLinks[pagerLinks.length - 1];
            if (targetLink && targetLink.href) {
              e.preventDefault();
              beginNavFeedback(targetLink);
              location.href = targetLink.href;
            }
          }
          return;
        }

        if (!e.metaKey && !e.ctrlKey && !e.altKey) {
          if (e.key === '[') {
            e.preventDefault();
            toggleLeftSidebar();
          } else if (e.key === ']') {
            e.preventDefault();
            toggleRightSidebar();
          } else if (e.key === '\\') {
            e.preventDefault();
            toggleWorkbench();
          }
        }
      });

      // Register offline Service Worker over HTTP/HTTPS (skip on localhost so dev edits never get stuck in cache)
      if (typeof navigator !== 'undefined' && navigator.serviceWorker && typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) {
        var isLocalDev = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
        if (isLocalDev && navigator.serviceWorker.getRegistrations) {
          navigator.serviceWorker.getRegistrations().then(function (regs) {
            regs.forEach(function (r) { r.unregister(); });
          }).catch(function () {});
        } else {
          var swPrefix = (detectPageContext() === 'stop' || detectPageContext() === 'exam') ? '../' : './';
          navigator.serviceWorker.register(swPrefix + 'sw.js').then(function (reg) {
            if (reg && reg.update) reg.update();
          }).catch(function () {});
        }
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initDomBindings);
    } else {
      initDomBindings();
    }
  }

  window.ADASiteShell = {
    STOPS_CATALOG: STOPS_CATALOG,
    detectPageContext: detectPageContext,
    resolveInternalHref: resolveInternalHref,
    prepareStudyMapRail: prepareStudyMapRail,
    searchCorpus: searchCorpus,
    buildStopTocData: buildStopTocData,
    renderWorkbenchTab: renderWorkbenchTab,
    toggleWorkbench: toggleWorkbench,
    toggleLeftSidebar: toggleLeftSidebar,
    toggleRightSidebar: toggleRightSidebar,
    cycleWorkbenchWidth: cycleWorkbenchWidth,
    setThemeExplicit: setThemeExplicit,
    refreshHubMetrics: refreshHubMetrics
  };
})();

/* v8: in-page targets built by runtime widgets (for example ladder.html#v-tre, a Vault entry) do not exist yet when the
   browser tries its own fragment scroll, so the page stayed at the top. Retry once everything has been built. */
(function () {
  function jump() {
    var id = ''; try { id = decodeURIComponent((location.hash || '').slice(1)); } catch (_) { return; }
    var t = id && document.getElementById(id);
    if (!t) return;
    var r = t.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.9) t.scrollIntoView({ block: 'start' });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('load', function () { setTimeout(jump, 60); setTimeout(jump, 600); });
})();
