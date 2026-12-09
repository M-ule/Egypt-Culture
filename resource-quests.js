// Heroes of History Wiki → Allied Cultures → Quests. Step numbers follow the wiki.
const RESOURCE_QUEST_GROUPS = [
  ["이벤트 시작",[["raw-1-1","개별 퀘스트 1",{"데벤":25}],["raw-1-2","개별 퀘스트 2",{"데벤":50}],["raw-1-3","개별 퀘스트 3",{"데벤":75}],["raw-1-complete","묶음 완료",{"데벤":250}]]],
  ["파피루스 두루마리",[["raw-2-1","개별 퀘스트 1",{"파피루스":60}],["raw-2-2","개별 퀘스트 2",{"파피루스":120}],["raw-2-3","개별 퀘스트 3",{"파피루스":200}],["raw-2-4","개별 퀘스트 4",{"파피루스":250}],["raw-2-complete","묶음 완료",{"데벤":500}]]],
  ["앙크",[["raw-3-1","개별 퀘스트 1",{"금":40}],["raw-3-2","개별 퀘스트 2",{"금":80}],["raw-3-3","개별 퀘스트 3",{"금":120}],["raw-3-4","개별 퀘스트 4",{"금":150}],["raw-3-complete","묶음 완료",{"데벤":500}]]],
  ["관개",[["raw-4-1","개별 퀘스트 1",{"데벤":150}],["raw-4-2","개별 퀘스트 2",{"파피루스":300}],["raw-4-3","개별 퀘스트 3",{"금":250}],["raw-4-4","개별 퀘스트 4",{"데벤":300}],["raw-4-complete","묶음 완료",{"데벤":750}]]],
  ["노동력",[["raw-5-1","개별 퀘스트 1",{"데벤":1000}],["raw-5-2","개별 퀘스트 2",{"데벤":2000}],["raw-5-3","개별 퀘스트 3",{"데벤":3000}],["raw-5-complete","묶음 완료",{"파피루스":5000,"금":3100}]]],
  ["위대함을 향한 길",[["raw-6-1","개별 퀘스트 1",{"데벤":10000}],["raw-6-2","개별 퀘스트 2",{"파피루스":5000}],["raw-6-3","개별 퀘스트 3",{"금":6000}],["raw-6-4","개별 퀘스트 4",{"파피루스":5000}],["raw-6-5","개별 퀘스트 5",{"데벤":30000}],["raw-6-6","개별 퀘스트 6",{"파피루스":20000}],["raw-6-7","개별 퀘스트 7",{"금":4000}],["raw-6-8","개별 퀘스트 8",{"금":8000}],["raw-6-complete","묶음 완료",{"데벤":250000}]]],
  ["나일강 건너기",[["raw-7-1","개별 퀘스트 1",{"파피루스":800}],["raw-7-2","개별 퀘스트 2",{"금":1600}],["raw-7-3","개별 퀘스트 3",{"파피루스":1200}]]],
  ["마지막 고비",[["raw-8-1","개별 퀘스트 1",{"데벤":100000}],["raw-8-2","개별 퀘스트 2",{"파피루스":50000}],["raw-8-3","개별 퀘스트 3",{"금":30000}],["raw-8-4","개별 퀘스트 4",{"데벤":150000}],["raw-8-5","개별 퀘스트 5",{"파피루스":100000}],["raw-8-6","개별 퀘스트 6",{"금":60000}],["raw-8-7","개별 퀘스트 7",{"데벤":200000}],["raw-8-8","개별 퀘스트 8",{"데벤":300000}]]],
  ["불가사의 1단계",[["raw-9-1","개별 퀘스트 1",{"데벤":500}],["raw-9-2","개별 퀘스트 2",{"데벤":1000}],["raw-9-3","개별 퀘스트 3",{"데벤":1500}],["raw-9-4","개별 퀘스트 4",{"데벤":3000}]]],
  ["불가사의 2단계",[["raw-10-1","개별 퀘스트 1",{"데벤":10000}],["raw-10-2","개별 퀘스트 2",{"데벤":15000}],["raw-10-4","개별 퀘스트 4",{"데벤":20000}]]],
  ["불가사의 3단계",[["raw-11-1","개별 퀘스트 1",{"데벤":30000}]]]
];
const RESOURCE_QUEST_LABELS = {};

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

function renderResourceQuests(selected, available = true) {
  const panel = document.getElementById('resourceQuestPanel');
  panel.hidden = !available;
  if (!available) return;

  const list = panel.querySelector('.resource-quest-list');
  if (!list.hasChildNodes()) {
    list.innerHTML = RESOURCE_QUEST_GROUPS.map(([title, entries]) => {
      const cards = entries.map(([id, label, items]) =>
        '<label><input type="checkbox" data-resource-quest="' + id + '" aria-label="' +
        title + ' · ' + label + ' · ' + formatResourceQuestItems(items) + '">' +
        '<span><strong>' + label + '</strong><small>' + formatResourceQuestItems(items) + '</small></span></label>'
      ).join('');
      return '<details><summary>' + title + '</summary><div class="quest-reward-options">' + cards + '</div></details>';
    }).join('');
  }
  for (const input of list.querySelectorAll('input')) {
    input.checked = selected?.[input.dataset.resourceQuest] === true;
  }
  const totals = formatResourceQuestItems(resourceQuestTotals(selected));
  const status = panel.querySelector('.resource-quest-totals');
  status.textContent = totals ? '선택한 자원 보상 · ' + totals : '';
  status.hidden = !totals;
}

function formatResourceQuestItems(items) {
  return Object.entries(items).map(([name, amount]) =>
    (RESOURCE_QUEST_LABELS[name] || name) + ' +' + amount.toLocaleString('ko-KR')
  ).join(' · ');
}

function bindResourceQuests(onChange) {
  document.getElementById('resourceQuestPanel').addEventListener('change', event => {
    const id = event.target.dataset.resourceQuest;
    if (Object.hasOwn(RESOURCE_QUEST_ITEMS, id)) onChange(id, event.target.checked);
  });
}
