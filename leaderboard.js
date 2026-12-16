"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var leaderboard = (function () {
    var TOP_N = 20;
    var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var SWIPE_DISTANCE = 30;
    // Keys mashed while dying must not become initials.
    var INPUT_GRACE_MS = 600;
    var LIVE_API = 'https://block-invaders-api.claude-reviews-timer.workers.dev';
    // A page served from localhost may point at a local API with ?api=
    var isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    var apiOverride = isLocal ? new URLSearchParams(location.search).get('api') : null;
    var scoresUrl = "".concat(apiOverride || LIVE_API, "/scores");
    var session = 0;
    var stopKeys = null;
    var request = function (init) {
        return fetch(scoresUrl, __assign(__assign({}, init), { signal: AbortSignal.timeout(8000) })).then(function (res) {
            if (!res.ok) {
                throw new Error(String(res.status));
            }
            return res.json();
        });
    };
    var qualifies = function (scores, score) {
        return score > 0 && (scores.length < TOP_N || score > scores[scores.length - 1].score);
    };
    var el = function (tag, className, text) {
        var node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined) {
            node.textContent = text;
        }
        return node;
    };
    var renderList = function (scores, highlightRank) {
        var list = el('ol', 'lb-list');
        if (scores.length === 0) {
            list.className = 'lb-empty';
            list.appendChild(el('li', undefined, 'No scores yet'));
            return list;
        }
        scores.forEach(function (entry, i) {
            var row = el('li', i + 1 === highlightRank ? 'lb-row lb-mine' : 'lb-row');
            row.appendChild(el('span', 'lb-rank', String(i + 1)));
            row.appendChild(el('span', 'lb-name', entry.initials));
            row.appendChild(el('span', 'lb-score', String(entry.score)));
            list.appendChild(row);
        });
        return list;
    };
    var stopEntry = function () {
        if (stopKeys) {
            stopKeys();
            stopKeys = null;
        }
    };
    // Three letter slots set with the arrow keys, typing, taps on the arrows or swipes.
    var buildEntry = function (onSubmit, start) {
        if (start === void 0) { start = 'AAA'; }
        var letters = start.split('').map(function (c) { return LETTERS.indexOf(c); });
        var selected = 0;
        var openedAt = Date.now();
        var wrap = el('div', 'lb-entry');
        wrap.appendChild(el('p', 'lb-prompt', 'Top 20! Enter your initials'));
        var slotsBox = el('div', 'lb-slots');
        var slotEls = [];
        var letterEls = [];
        var draw = function () {
            slotEls.forEach(function (slot, i) {
                slot.classList.toggle('selected', i === selected);
                letterEls[i].textContent = LETTERS.charAt(letters[i]);
            });
        };
        var select = function (i) {
            selected = Math.max(0, Math.min(2, i));
            draw();
        };
        var step = function (delta) {
            letters[selected] = (letters[selected] + delta + LETTERS.length) % LETTERS.length;
            draw();
        };
        var initials = function () { return letters.map(function (n) { return LETTERS.charAt(n); }).join(''); };
        [0, 1, 2].forEach(function (i) {
            var slot = el('div', 'lb-slot');
            var up = el('button', 'lb-arrow lb-up');
            var letter = el('span', 'lb-letter');
            var down = el('button', 'lb-arrow lb-down');
            up.setAttribute('aria-label', "Next letter for slot ".concat(i + 1));
            down.setAttribute('aria-label', "Previous letter for slot ".concat(i + 1));
            up.addEventListener('click', function () {
                select(i);
                step(1);
            });
            down.addEventListener('click', function () {
                select(i);
                step(-1);
            });
            letter.addEventListener('click', function () { return select(i); });
            slot.appendChild(up);
            slot.appendChild(letter);
            slot.appendChild(down);
            slotsBox.appendChild(slot);
            slotEls.push(slot);
            letterEls.push(letter);
        });
        wrap.appendChild(slotsBox);
        var ok = el('button', 'play lb-ok', 'OK');
        ok.addEventListener('click', function () { return onSubmit(initials()); });
        wrap.appendChild(ok);
        draw();
        var onKey = function (e) {
            if (Date.now() - openedAt < INPUT_GRACE_MS || e.ctrlKey || e.metaKey || e.altKey) {
                return;
            }
            if (e.code === 'ArrowUp') {
                step(1);
            }
            else if (e.code === 'ArrowDown') {
                step(-1);
            }
            else if (e.code === 'ArrowLeft') {
                select(selected - 1);
            }
            else if (e.code === 'ArrowRight') {
                select(selected + 1);
            }
            else if (e.code === 'Backspace') {
                select(selected - 1);
            }
            else if (e.code === 'Enter') {
                onSubmit(initials());
            }
            else if (/^[a-zA-Z]$/.test(e.key)) {
                letters[selected] = LETTERS.indexOf(e.key.toUpperCase());
                select(selected + 1);
            }
            else {
                return;
            }
            e.preventDefault();
        };
        document.addEventListener('keydown', onKey);
        stopKeys = function () { return document.removeEventListener('keydown', onKey); };
        var touchX = 0;
        var touchY = 0;
        slotsBox.addEventListener('touchstart', function (e) {
            touchX = e.touches[0].clientX;
            touchY = e.touches[0].clientY;
        }, { passive: true });
        slotsBox.addEventListener('touchend', function (e) {
            var dx = e.changedTouches[0].clientX - touchX;
            var dy = e.changedTouches[0].clientY - touchY;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE) {
                return;
            }
            if (Math.abs(dy) > Math.abs(dx)) {
                step(dy < 0 ? 1 : -1);
            }
            else {
                select(selected + (dx > 0 ? 1 : -1));
            }
            if (e.cancelable) {
                e.preventDefault();
            }
        });
        return wrap;
    };
    // Fills the game-over overlay: result, then the board, asking for initials first on a top 20 score.
    var present = function (overlay, replayButton, result) {
        var mine = ++session;
        var isCurrent = function () { return mine === session; };
        stopEntry();
        var show = function () {
            var nodes = [];
            for (var _i = 0; _i < arguments.length; _i++) {
                nodes[_i] = arguments[_i];
            }
            if (!isCurrent()) {
                return;
            }
            overlay.innerHTML = '';
            overlay.classList.add('results');
            var box = el('div', 'lb');
            box.appendChild(el('p', 'lb-title', 'Game Over'));
            box.appendChild(el('p', 'lb-result', "Level ".concat(result.level, "   Score ").concat(result.score)));
            nodes.forEach(function (node) { return box.appendChild(node); });
            box.appendChild(replayButton);
            overlay.appendChild(box);
        };
        var note = function (text) { return el('p', 'lb-note', text); };
        show(note('Loading scores...'));
        request().then(function (_a) {
            var scores = _a.scores;
            if (!isCurrent()) {
                return;
            }
            if (!qualifies(scores, result.score)) {
                show(renderList(scores));
                return;
            }
            var submit = function (initials) {
                stopEntry();
                show(note('Saving...'));
                request({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ initials: initials, score: result.score, level: result.level }),
                }).then(function (board) { return show(renderList(board.scores, board.rank)); }, function () {
                    if (!isCurrent()) {
                        return;
                    }
                    show(note('Could not save your score'), buildEntry(submit, initials));
                });
            };
            show(buildEntry(submit));
        }, function () { return show(note('Leaderboard unavailable')); });
    };
    // Leaves the game-over screen for good: late answers are dropped and the keys are released.
    var dismiss = function (overlay) {
        session++;
        stopEntry();
        overlay.classList.remove('results');
    };
    var mount = function (container) {
        request().then(function (_a) {
            var scores = _a.scores;
            container.innerHTML = '';
            container.appendChild(el('h2', undefined, 'Top 20'));
            container.appendChild(renderList(scores));
        }, function () {
            container.innerHTML = '';
            container.appendChild(el('p', 'lb-note', 'Leaderboard unavailable'));
        });
    };
    return { present: present, dismiss: dismiss, mount: mount };
})();
var startScreenBoard = document.getElementById('leaderboard');
if (startScreenBoard) {
    leaderboard.mount(startScreenBoard);
}
