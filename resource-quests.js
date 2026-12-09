// Heroes of History Wiki → Allied Cultures → Quests. Step numbers follow the wiki.
const RESOURCE_QUEST_GROUPS = [
  ["노동력",[["raw-5-1",1,{"데벤":1000}],["raw-5-2",2,{"데벤":2000}],["raw-5-3",3,{"데벤":3000}],["raw-5-complete",null,{"파피루스":5000,"금":3100}]]],
  ["위대함을 향한 길",[["raw-6-1",1,{"데벤":10000}],["raw-6-2",2,{"파피루스":5000}],["raw-6-3",3,{"금":6000}],["raw-6-4",4,{"파피루스":5000}],["raw-6-5",5,{"데벤":30000}],["raw-6-6",6,{"파피루스":20000}],["raw-6-7",7,{"금":4000}],["raw-6-8",8,{"금":8000}],["raw-6-complete",null,{"데벤":250000}]]],
  ["나일강 건너기",[["raw-7-1",1,{"파피루스":800}],["raw-7-2",2,{"금":1600}],["raw-7-3",3,{"파피루스":1200}]]],
  ["마지막 고비",[["raw-8-1",1,{"데벤":100000}],["raw-8-2",2,{"파피루스":50000}],["raw-8-3",3,{"금":30000}],["raw-8-4",4,{"데벤":150000}],["raw-8-5",5,{"파피루스":100000}],["raw-8-6",6,{"금":60000}],["raw-8-7",7,{"데벤":200000}],["raw-8-8",8,{"데벤":300000}]]],
  ["불가사의 1단계",[["raw-9-2",2,{"데벤":1000}],["raw-9-3",3,{"데벤":1500}],["raw-9-4",4,{"데벤":3000}]]],
  ["불가사의 2단계",[["raw-10-1",1,{"데벤":10000}],["raw-10-2",2,{"데벤":15000}],["raw-10-4",4,{"데벤":20000}]]],
  ["불가사의 3단계",[["raw-11-1",1,{"데벤":30000}]]]
];
const RESOURCE_QUEST_LABELS = {};
const RESOURCE_QUEST_CURRENCY = "데벤";

const RESOURCE_QUEST_ITEMS = Object.fromEntries(
  RESOURCE_QUEST_GROUPS.flatMap(([, entries]) => entries.map(([id, , items]) => [id, items]))
);

function normalizeResourceQuests(saved) {
  return Object.fromEntries(Object.keys(RESOURCE_QUEST_ITEMS)
    .filter(id => saved?.[id] === true).map(id => [id, true]));
}

function resourceQuestTotals(selected) {
  const totals = {};
  for (const [id, checked] of Object.entries(selected || {})) {
    if (checked !== true || !Object.hasOwn(RESOURCE_QUEST_ITEMS, id)) continue;
    for (const [name, amount] of Object.entries(RESOURCE_QUEST_ITEMS[id])) {
      totals[name] = (totals[name] || 0) + amount;
    }
  }
  return totals;
}

const RESOURCE_QUEST_AREAS = {"base":["파피루스","금"]};

function renderResourceQuests(selected, available = true, sharedRewards = []) {
  const entries = RESOURCE_QUEST_GROUPS.flatMap(([group, rows]) => rows.map(([id, step, items]) => [
    id, step === null ? group : group + ' · ' + step, items, selected?.[id] === true,
  ])).concat(sharedRewards);
  for (const panel of document.querySelectorAll('[data-resource-quest-area]')) {
    const area = panel.dataset.resourceQuestArea;
    const names = area === 'currency' ? [RESOURCE_QUEST_CURRENCY] : RESOURCE_QUEST_AREAS[area];
    const rows = entries.flatMap(([id, title, items, checked]) => {
      const amounts = Object.entries(items).filter(([name]) => names.includes(name));
      return amounts.length ? [[id, title, amounts, checked]] : [];
    });
    panel.hidden = !available || rows.length === 0;
    if (panel.hidden) continue;

    const options = panel.querySelector('.quest-reward-options');
    if (!options.hasChildNodes()) {
      options.innerHTML = rows.map(([id, title, amounts]) =>
        '<label><input type="checkbox" data-resource-quest="' + id + '">' +
        '<span><strong>' + title + '</strong><small>' + formatResourceQuestItems(amounts) + '</small></span></label>'
      ).join('');
    }
    const selections = new Map(rows.map(([id, , , checked]) => [id, checked]));
    for (const input of options.querySelectorAll('input')) {
      input.checked = selections.get(input.dataset.resourceQuest) === true;
    }
    const status = panel.querySelector('.resource-quest-totals');
    if (status) {
      const total = rows.reduce((sum, [, , amounts, checked]) => sum + (checked ? amounts[0][1] : 0), 0);
      status.textContent = total ? '선택 합계 · ' + formatResourceQuestItems([[RESOURCE_QUEST_CURRENCY, total]]) : '';
      status.hidden = !total;
    }
  }
}

function formatResourceQuestItems(items) {
  return items.map(([name, amount]) =>
    (RESOURCE_QUEST_LABELS[name] || name) + ' +' + amount.toLocaleString('ko-KR')
  ).join(' · ');
}

function bindResourceQuests(onChange, onSharedChange = onChange) {
  for (const panel of document.querySelectorAll('[data-resource-quest-area]')) {
    panel.addEventListener('change', event => {
      const id = event.target.dataset.resourceQuest;
      if (!id) return;
      if (Object.hasOwn(RESOURCE_QUEST_ITEMS, id)) onChange(id, event.target.checked);
      else onSharedChange(id, event.target.checked);
    });
  }
}
