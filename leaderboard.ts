interface ScoreEntry {
  initials: string;
  score: number;
}

interface BoardResponse {
  scores: ScoreEntry[];
  rank?: number | null;
}

interface GameResult {
  level: number;
  score: number;
}

const leaderboard = (() => {
  const TOP_N = 20;
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const SWIPE_DISTANCE = 30;
  // Keys mashed while dying must not become initials.
  const INPUT_GRACE_MS = 600;
  const LIVE_API = 'https://block-invaders-api.claude-reviews-timer.workers.dev';

  // A page served from localhost may point at a local API with ?api=
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const apiOverride = isLocal ? new URLSearchParams(location.search).get('api') : null;
  const scoresUrl = `${apiOverride || LIVE_API}/scores`;

  let session = 0;
  let stopKeys: (() => void) | null = null;

  const request = (init?: RequestInit): Promise<BoardResponse> =>
    fetch(scoresUrl, { ...init, signal: AbortSignal.timeout(8000) }).then(res => {
      if (!res.ok) {
        throw new Error(String(res.status));
      }
      return res.json();
    });

  const qualifies = (scores: ScoreEntry[], score: number): boolean =>
    score > 0 && (scores.length < TOP_N || score > scores[scores.length - 1].score);

  const el = (tag: string, className?: string, text?: string): HTMLElement => {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  };

  const renderList = (scores: ScoreEntry[], highlightRank?: number | null): HTMLElement => {
    const list = el('ol', 'lb-list');
    if (scores.length === 0) {
      list.className = 'lb-empty';
      list.appendChild(el('li', undefined, 'No scores yet'));
      return list;
    }
    scores.forEach((entry, i) => {
      const row = el('li', i + 1 === highlightRank ? 'lb-row lb-mine' : 'lb-row');
      row.appendChild(el('span', 'lb-rank', String(i + 1)));
      row.appendChild(el('span', 'lb-name', entry.initials));
      row.appendChild(el('span', 'lb-score', String(entry.score)));
      list.appendChild(row);
    });
    return list;
  };

  const stopEntry = () => {
    if (stopKeys) {
      stopKeys();
      stopKeys = null;
    }
  };

  // Three letter slots set with the arrow keys, typing, taps on the arrows or swipes.
  const buildEntry = (onSubmit: (initials: string) => void, start = 'AAA'): HTMLElement => {
    const letters = start.split('').map(c => LETTERS.indexOf(c));
    let selected = 0;
    const openedAt = Date.now();

    const wrap = el('div', 'lb-entry');
    wrap.appendChild(el('p', 'lb-prompt', 'Top 20! Enter your initials'));
    const slotsBox = el('div', 'lb-slots');
    const slotEls: HTMLElement[] = [];
    const letterEls: HTMLElement[] = [];

    const draw = () => {
      slotEls.forEach((slot, i) => {
        slot.classList.toggle('selected', i === selected);
        letterEls[i].textContent = LETTERS.charAt(letters[i]);
      });
    };
    const select = (i: number) => {
      selected = Math.max(0, Math.min(2, i));
      draw();
    };
    const step = (delta: number) => {
      letters[selected] = (letters[selected] + delta + LETTERS.length) % LETTERS.length;
      draw();
    };
    const initials = () => letters.map(n => LETTERS.charAt(n)).join('');

    [0, 1, 2].forEach(i => {
      const slot = el('div', 'lb-slot');
      const up = el('button', 'lb-arrow lb-up');
      const letter = el('span', 'lb-letter');
      const down = el('button', 'lb-arrow lb-down');
      up.setAttribute('aria-label', `Next letter for slot ${i + 1}`);
      down.setAttribute('aria-label', `Previous letter for slot ${i + 1}`);
      up.addEventListener('click', () => {
        select(i);
        step(1);
      });
      down.addEventListener('click', () => {
        select(i);
        step(-1);
      });
      letter.addEventListener('click', () => select(i));
      slot.appendChild(up);
      slot.appendChild(letter);
      slot.appendChild(down);
      slotsBox.appendChild(slot);
      slotEls.push(slot);
      letterEls.push(letter);
    });
    wrap.appendChild(slotsBox);

    const ok = el('button', 'play lb-ok', 'OK');
    ok.addEventListener('click', () => onSubmit(initials()));
    wrap.appendChild(ok);
    draw();

    const onKey = (e: KeyboardEvent) => {
      if (Date.now() - openedAt < INPUT_GRACE_MS || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      if (e.code === 'ArrowUp') {
        step(1);
      } else if (e.code === 'ArrowDown') {
        step(-1);
      } else if (e.code === 'ArrowLeft') {
        select(selected - 1);
      } else if (e.code === 'ArrowRight') {
        select(selected + 1);
      } else if (e.code === 'Backspace') {
        select(selected - 1);
      } else if (e.code === 'Enter') {
        onSubmit(initials());
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        letters[selected] = LETTERS.indexOf(e.key.toUpperCase());
        select(selected + 1);
      } else {
        return;
      }
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    stopKeys = () => document.removeEventListener('keydown', onKey);

    let touchX = 0;
    let touchY = 0;
    slotsBox.addEventListener(
      'touchstart',
      e => {
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
      },
      { passive: true }
    );
    slotsBox.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE) {
        return;
      }
      if (Math.abs(dy) > Math.abs(dx)) {
        step(dy < 0 ? 1 : -1);
      } else {
        select(selected + (dx > 0 ? 1 : -1));
      }
      if (e.cancelable) {
        e.preventDefault();
      }
    });

    return wrap;
  };

  // Fills the game-over overlay: result, then the board, asking for initials first on a top 20 score.
  const present = (overlay: HTMLElement, replayButton: HTMLButtonElement, result: GameResult) => {
    const mine = ++session;
    const isCurrent = () => mine === session;
    stopEntry();

    const show = (...nodes: HTMLElement[]) => {
      if (!isCurrent()) {
        return;
      }
      overlay.innerHTML = '';
      overlay.classList.add('results');
      const box = el('div', 'lb');
      box.appendChild(el('p', 'lb-title', 'Game Over'));
      box.appendChild(el('p', 'lb-result', `Level ${result.level}   Score ${result.score}`));
      nodes.forEach(node => box.appendChild(node));
      box.appendChild(replayButton);
      overlay.appendChild(box);
    };
    const note = (text: string) => el('p', 'lb-note', text);

    show(note('Loading scores...'));
    request().then(
      ({ scores }) => {
        if (!isCurrent()) {
          return;
        }
        if (!qualifies(scores, result.score)) {
          show(renderList(scores));
          return;
        }
        const submit = (initials: string) => {
          stopEntry();
          show(note('Saving...'));
          request({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initials, score: result.score, level: result.level }),
          }).then(
            board => show(renderList(board.scores, board.rank)),
            () => {
              if (!isCurrent()) {
                return;
              }
              show(note('Could not save your score'), buildEntry(submit, initials));
            }
          );
        };
        show(buildEntry(submit));
      },
      () => show(note('Leaderboard unavailable'))
    );
  };

  // Leaves the game-over screen for good: late answers are dropped and the keys are released.
  const dismiss = (overlay: HTMLElement) => {
    session++;
    stopEntry();
    overlay.classList.remove('results');
  };

  const mount = (container: HTMLElement) => {
    request().then(
      ({ scores }) => {
        container.innerHTML = '';
        container.appendChild(el('h2', undefined, 'Top 20'));
        container.appendChild(renderList(scores));
      },
      () => {
        container.innerHTML = '';
        container.appendChild(el('p', 'lb-note', 'Leaderboard unavailable'));
      }
    );
  };

  return { present, dismiss, mount };
})();

const startScreenBoard = document.getElementById('leaderboard');
if (startScreenBoard) {
  leaderboard.mount(startScreenBoard);
}
