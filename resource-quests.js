// Heroes of History Wiki → Allied Cultures → Quests. Step numbers follow the wiki.
const RESOURCE_QUEST_GROUPS = [
  ["마지막 고비",[["raw-8-2",2,{"파피루스":50000}],["raw-8-3",3,{"금":30000}],["raw-8-5",5,{"파피루스":100000}],["raw-8-6",6,{"금":60000}]]]
];
const RESOURCE_QUEST_LABELS = {};
const RESOURCE_QUEST_CURRENCY = "데벤";

// Completion requirements paraphrased from https://heroesofhistory.wiki/allied-cultures#quests
const QUEST_CONDITIONS = {
  "raw-8-2": "영토 7칸 확보 및 Lv.4 건물 20개 보유.",
  "raw-8-3": "이집트 기술 19개 연구 완료 및 Lv.5 관개 시설 5개 보유.",
  "raw-8-5": "이집트 기술 23개 연구 완료 및 Lv.5 건물 25개 보유.",
  "raw-8-6": "Lv.6 관개 시설 6개 보유.",
  "nileCrossing": "나일강 다리 공사 3단계 모두 완료.",
  "finalStretch": "전체 8단계 완료. 마지막 단계 조건은 이집트 기술 27개 연구 완료 및 Lv.6 건물 34개 보유.",
};

function questRewardOption(id, title, amounts, checkboxMarkup) {
  const condition = QUEST_CONDITIONS[id];
  const escape = value => value.replace(/[&"<>]/g, char => ({'&':'&amp;', '"':'&quot;', '<':'&lt;', '>':'&gt;'}[char]));
  const help = condition
    ? '<button type="button" class="info-tip" aria-label="' + escape(title + ' 완료 조건') +
      '" data-tip="' + escape(condition) + '">i</button>'
    : '';
  return '<div class="quest-reward-option"><label>' + checkboxMarkup + '<span><strong>' +
    escape(title) + '</strong><small>' + escape(amounts) + '</small></span></label>' + help + '</div>';
}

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
        questRewardOption(id, title, formatResourceQuestItems(amounts),
          '<input type="checkbox" data-resource-quest="' + id + '">')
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

// The wiki lists the same 11 questlines for Abu Simbel, Cheops Pyramid and Great Sphinx.
// Only the event title and the Wonder named in the last three questlines differ.
const CITY_QUEST_EVENT_TITLES = {
  "아부심벨": "선견자의 초대",
  "쿠푸왕의 피라미드": "대축제",
  "대스핑크스": "무역 박람회",
};

function egyptCityQuestlines(wonder) {
  if (!Object.hasOwn(CITY_QUEST_EVENT_TITLES, wonder)) return [];

  const wonderStage = level => wonder + " Lv." + level + " 달성.";
  const egyptianAntimatter = "이집트 반물질";
  const legendaryPiece = "전설 반물질 조각";

  return [
    [CITY_QUEST_EVENT_TITLES[wonder], [
      ["‘이집트의 부상’ 연구 완료.", {"데벤": 25}],
      ["Lv.1 작은 주택 4채 및 Lv.1 주택 1채 보유.", {"데벤": 50}],
      ["데벤 50 수집.", {"데벤": 75}],
    ], {"데벤": 250}],
    ["파피루스 두루마리", [
      ["‘파피루스 두루마리’ 연구 완료.", {"파피루스": 60}],
      ["Lv.1 파피루스 밭 또는 Lv.1 호화 파피루스 밭 1개 보유.", {"파피루스": 120}],
      ["파피루스 15 수집 및 Lv.1 파피루스 압착소 1개 보유.", {"파피루스": 200}],
      ["파피루스 두루마리 4개 수집.", {"파피루스": 250}],
    ], {"데벤": 500}],
    ["앙크", [
      ["‘앙크’ 연구 완료.", {"금": 40}],
      ["Lv.1 금광 또는 Lv.1 호화 금광 1개 보유.", {"금": 80}],
      ["금 10 수집 및 Lv.1 금세공소 1개 보유.", {"금": 120}],
      ["앙크 3개 수집.", {"금": 150}],
    ], {"데벤": 500}],
    ["관개", [
      ["데벤 300 보유 및 ‘물레방아’ 연구 완료.", {"데벤": 150}],
      ["영토 2칸 확보.", {"파피루스": 300}],
      ["Lv.1 작은 우물 2개 또는 Lv.1 오아시스 1개 보유.", {"금": 250}],
      ["관개 등급 1 이상인 건물 5개 보유.", {"데벤": 300}],
    ], {"데벤": 750}],
    ["노동력", [
      ["‘이집트 외교’ 연구 완료 및 영토 3칸 확보.", {"데벤": 1000}],
      ["Lv.2 작은 주택 6채 또는 Lv.2 호화 주택 2채 보유.", {"데벤": 2000}],
      ["데벤 500 수집 및 영토 4칸 확보.", {"데벤": 3000}],
    ], {"파피루스": 5000, "금": 3100}],
    ["위대함을 향한 길", [
      ["이집트 기술 7개 연구 완료 및 Lv.2 건물 8개 보유.", {"데벤": 10000}],
      ["이집트 기술 9개 연구 완료 및 Lv.2 관개 시설 4개 보유.", {"파피루스": 5000}],
      ["관개 등급 2 이상인 건물 10개 및 관개 등급 2 이상인 작업장 2개 보유.", {"금": 6000}],
      ["이집트 기술 11개 연구 완료 및 Lv.2 관개 시설 6개 보유.", {"파피루스": 5000}],
      ["Lv.3 파피루스 압착소 및 Lv.3 금세공소 각각 1개 보유.", {"데벤": 30000}],
      ["이집트 기술 11개 연구 완료 및 Lv.3 건물 12개 보유.", {"파피루스": 20000}],
      ["Lv.3 관개 시설 5개 및 관개 등급 3인 건물 8개 보유.", {"금": 4000}],
      ["‘추출법’ 연구 완료.", {"금": 8000}],
    ], {"데벤": 250000}],
    ["나일강 건너기", [
      ["나일강 다리 공사 1단계 완료.", {"파피루스": 800}],
      ["나일강 다리 공사 2단계까지 완료.", {"금": 1600}],
      ["나일강 다리 공사 3단계까지 완료.", {"파피루스": 1200}],
    ], {"파피루스 두루마리": 800, "앙크": 600}],
    ["마지막 고비", [
      ["Lv.4 파피루스 압착소 및 Lv.4 금세공소 각각 1개 보유.", {"데벤": 100000}],
      [QUEST_CONDITIONS["raw-8-2"], RESOURCE_QUEST_ITEMS["raw-8-2"]],
      [QUEST_CONDITIONS["raw-8-3"], RESOURCE_QUEST_ITEMS["raw-8-3"]],
      ["관개 등급 3인 건물 15개 보유.", {"데벤": 150000}],
      [QUEST_CONDITIONS["raw-8-5"], RESOURCE_QUEST_ITEMS["raw-8-5"]],
      [QUEST_CONDITIONS["raw-8-6"], RESOURCE_QUEST_ITEMS["raw-8-6"]],
      ["이집트 기술 25개 연구 완료 및 Lv.6 건물 28개 보유.", {"데벤": 200000}],
      ["이집트 기술 27개 연구 완료 및 Lv.6 건물 34개 보유.", {"데벤": 300000}],
    ], {"예복": 5000, "황금 가면": 3300}],
    ["불가사의 1단계", [
      [wonderStage(1), {"데벤": 500}],
      [wonderStage(3), {"데벤": 1000}],
      [wonderStage(5), {"데벤": 1500}],
      [wonderStage(10), {"데벤": 3000}],
    ], {[egyptianAntimatter]: 2}],
    ["불가사의 2단계", [
      [wonderStage(15), {"데벤": 10000}],
      [wonderStage(20), {"데벤": 15000}],
      [wonderStage(24), {[egyptianAntimatter]: 1}],
      [wonderStage(25), {"데벤": 20000}],
    ], {[egyptianAntimatter]: 2}],
    ["불가사의 3단계", [
      [wonderStage(30), {"데벤": 30000}],
      [wonderStage(35), {[legendaryPiece]: 1}],
      [wonderStage(40), {[egyptianAntimatter]: 3}],
      [wonderStage(45), {[egyptianAntimatter]: 5}],
      [wonderStage(50), {[legendaryPiece]: 1}],
    ], {[egyptianAntimatter]: 15}],
  ];
}
