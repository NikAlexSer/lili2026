(function (root) {
  'use strict';
  const initial = () => ({ version: 2, phase: 'intro', collected: [], built: [], rewards: [], reward: null, hints: {}, startedAt: null, finishedAt: null });
  function create(content) {
    const stages = new Map(content.stages.map(x => [x.id, x]));
    const resources = new Map(content.resources.map(x => [x.id, x]));
    const codes = new Map([...content.stages, ...content.resources].map(x => [x.code, x]));
    const phases = new Set(['intro', 'island', 'epilogue', ...stages.keys()]);
    function normalize(value) {
      if (!value || value.version !== 2 || !phases.has(value.phase)) return initial();
      const s = initial();
      const unique = (a, valid) => Array.isArray(a) ? [...new Set(a.filter(x => valid.includes(x)))] : [];
      s.phase = value.phase;
      s.collected = unique(value.collected, [...resources.keys()]);
      s.rewards = unique(value.rewards, content.rewards.map(x => x.id));
      if (s.collected.length === resources.size && Array.isArray(value.built)) {
        for (const [i, b] of content.buildings.entries()) { if (value.built[i] !== b.id) break; s.built.push(b.id); }
      }
      if (value.reward && s.rewards.includes(value.reward)) s.reward = value.reward;
      if (s.phase === 'epilogue' && !s.rewards.includes('catan')) s.phase = 'final';
      if (s.phase === 'final' && s.built.length !== content.buildings.length) s.phase = 'island';
      if (value.hints && typeof value.hints === 'object') for (const key of [...stages.keys(), ...resources.keys()]) s.hints[key] = Math.max(0, Math.min(2, Math.trunc(Number(value.hints[key]) || 0)));
      for (const k of ['startedAt', 'finishedAt']) if (Number.isFinite(value[k]) && value[k] > 0) s[k] = value[k];
      return s;
    }
    function inventory(s) {
      const r = Object.fromEntries(content.resources.map(x => [x.id, s.collected.includes(x.id) ? x.amount : 0]));
      for (const id of s.built) for (const [key, n] of Object.entries(content.buildings.find(x => x.id === id).cost)) r[key] -= n;
      return r;
    }
    function transition(input, a) {
      const s = JSON.parse(JSON.stringify(input));
      const fail = (message, kind = 'error') => ({ state: input, changed: false, message, kind });
      if (a.type === 'start') {
        if (s.phase !== 'intro') return fail('Приключение уже началось.', 'info');
        s.phase = 'carc'; s.startedAt = a.now || Date.now();
      } else if (a.type === 'continue') {
        if (!s.reward) return fail('Сейчас нет нового достижения.', 'info');
        s.reward = null;
      } else if (a.type === 'hint') {
        if (s.reward || !(s.phase === a.id || (s.phase === 'island' && resources.has(a.id)))) return fail('Эта подсказка пока недоступна.');
        s.hints[a.id] = Math.min(2, (s.hints[a.id] || 0) + 1);
      } else if (a.type === 'code') {
        const token = String(a.code || '').replace(/[\s-]/g, '');
        const alternate = token === '1111';
        const item = alternate
          ? s.phase === 'island'
            ? a.id ? resources.get(a.id) : content.resources.find(r => !s.collected.includes(r.id))
            : stages.get(s.phase)
          : codes.get(token);
        if (!item && !alternate) return fail('Такого кода нет. Проверь четыре цифры на карточке.');
        if (s.reward) return fail('Сначала забери награду и нажми «Продолжить».', 'info');
        if (s.phase === 'intro') return fail('Сначала нажми «Начать приключение», затем введи код.', 'info');
        if (!item) return fail(s.phase === 'island' ? 'Все припасы уже найдены. Пора строить.' : 'Приключение уже завершено.', 'info');
        const isResource = resources.has(item.id);
        if ((isResource && s.collected.includes(item.id)) || (item.reward && s.rewards.includes(item.reward))) return fail('Эта находка уже у тебя. Продолжай текущее задание.', 'info');
        if (s.phase === 'island' && isResource) {
          s.collected.push(item.id);
          return { state: s, changed: true, message: `${item.title}: +${item.amount}. Припасы найдены!`, kind: 'success' };
        }
        if (s.phase !== item.id) return fail('Эта карточка из другой части приключения. Сохрани её и вернись к текущей загадке.', 'info');
        s.phase = item.next;
        if (item.reward) { s.rewards.push(item.reward); s.reward = item.reward; }
        if (s.phase === 'epilogue') s.finishedAt = a.now || Date.now();
      } else if (a.type === 'build') {
        if (s.phase !== 'island' || s.reward) return fail('Строительство пока недоступно.');
        if (s.collected.length !== resources.size) return fail('Сначала найди все пять видов ресурсов.');
        const next = content.buildings[s.built.length];
        if (!next || next.id !== a.id) return fail('Эта постройка уже готова или её очередь ещё не пришла.', 'info');
        const stock = inventory(s);
        if (Object.entries(next.cost).some(([k, n]) => stock[k] < n)) return fail('Для этой постройки не хватает припасов.');
        s.built.push(next.id);
        if (s.built.length === content.buildings.length) s.phase = 'final';
        return { state: s, changed: true, message: `${next.title}: готово!`, kind: 'success' };
      } else return fail('Неизвестное действие.');
      return { state: s, changed: true, message: '', kind: 'success' };
    }
    return { initial, normalize, inventory, transition, stages, resources, codes };
  }
  root.QuestEngine = { create, initial };
  if (typeof module !== 'undefined') module.exports = root.QuestEngine;
})(globalThis);

