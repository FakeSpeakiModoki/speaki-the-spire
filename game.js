"use strict";

// ================= データ =================

// target: 省略=狙う敵を選ぶ / "all"=敵全員 / "front"=先頭（一番左）の敵だけ / "random"=1回ごとにランダムな敵
// sheepHits: 羊スピキを着ているときに増える攻撃回数
// pierce: 狙った敵の後ろ（右隣）の敵にも同じダメージ
// thorns: 次の自分のターンまで、攻撃してきた敵にこの値だけ反撃する（uniShield ならウニンセの盾を出す）
// weak: 当てた敵に攻撃力ダウンをこの数だけ付ける（攻撃力ダウンの敵の攻撃は WEAK_RATE 倍）
// vuln: 当てた敵に防御ダウンをこの数だけ付ける（防御ダウンの敵が受けるダメージは VULN_RATE 倍）
// vulnAll: ダメージより先に、敵全員に防御ダウンをこの数だけ付ける
// blockNext: 次の自分のターンの始めにも、この値のブロックを得る
// dmgFromBlock: 今のブロックと同じだけのダメージ
// turnDmg: パワー。この戦闘中、毎ターン開始時にランダムな敵へこの値のダメージ
// draw: カードをこの枚数だけ引く
// cleanse: 自分の攻撃力ダウン・防御ダウンを消す
// wear: パワー。その服（OUTFITS）に着替える
// forms: 着替え対応カード。着ている服（none / dr / sheep / nepiki）ごとの効果
// unusable: 使えないカード / fleeting: 手札に残ったままターンを終えると消える（捨て札に行かない）
// sfx: 使ったときに鳴らす音（audio/sfx/*.mp3）
// up: 休憩所で強化したときに上書きする値。デッキでは "strike+" のように + を付けて持つ
const CARDS = {
  // 汎用カード（どのキャラでも使う）。絵は game-icons.net のアイコン
  strike: { name: "攻撃",            type: "attack", cost: 1, dmg: 6,                     img: "art/icon_attack.svg", up: { dmg: 9 } },
  defend: { name: "防御",            type: "skill",  cost: 1, block: 6,                   img: "art/icon_defend.svg", up: { block: 9 } },
  // お着替え軸: お着替えで服を変え、着替え対応カードの効果を変える
  outfit_dr:     { name: "お着替え_Dr.スピキ", type: "power", cost: 1, wear: "dr",     img: "art/outfit_dr.png",     up: { cost: 0 } },
  outfit_sheep:  { name: "お着替え_羊スピキ",  type: "power", cost: 1, wear: "sheep",  img: "art/outfit_sheep.png",  up: { cost: 0 } },
  outfit_nepiki: { name: "お着替え_ネピキ",    type: "power", cost: 1, wear: "nepiki", img: "art/outfit_nepiki.png", up: { cost: 0 } },
  speaki_attack: { name: "スピキアタック", type: "attack", cost: 1, img: "art/player.png",
    forms: { none: { dmg: 7 }, dr: { dmg: 5, vuln: 2 }, sheep: { dmg: 4, hits: 2 }, nepiki: { dmg: 5, block: 5 } },
    up: { forms: { none: { dmg: 10 }, dr: { dmg: 7, vuln: 3 }, sheep: { dmg: 6 }, nepiki: { dmg: 7, block: 7 } } } },
  speaki_guard: { name: "スピキガード", type: "skill", cost: 1, img: "art/player.png",
    forms: { none: { block: 7 }, dr: { block: 5, vulnAll: 1 }, sheep: { block: 5, blockNext: 5 }, nepiki: { block: 8, thorns: 2 } },
    up: { forms: { none: { block: 10 }, dr: { block: 8 }, sheep: { block: 7, blockNext: 7 }, nepiki: { block: 11, thorns: 3 } } } },
  kimepose: { name: "決めポーズ", type: "attack", cost: 2, img: "art/player.png",
    forms: { none: { dmg: 12 }, dr: { vulnAll: 2, dmg: 7, target: "all" }, sheep: { dmg: 8, target: "all" }, nepiki: { dmgFromBlock: true } },
    up: { cost: 1 } },
  shion:  { name: "シオン・ザ・DB",  type: "attack", cost: 2, dmg: 11, pierce: true, weak: 2, img: "art/card_shion.png", sfx: "shion", up: { dmg: 15, weak: 3 } },
  drill:  { name: "レヴィドリル",    type: "attack", cost: 2, dmg: 8, target: "all",      img: "art/card_drill.png",  sfx: "drill", up: { dmg: 11 } },
  saw:    { name: "SAWなんだ！",     type: "attack", cost: 1, dmg: 5, hits: 2, target: "front", img: "art/card_saw.png", sfx: "sawnanda", up: { dmg: 7 } },
  uninse: { name: "ウニンセ",        type: "skill",  cost: 1, block: 6, thorns: 3, uniShield: true, img: "art/card_uninse.png", sfx: "uninse", up: { block: 9, thorns: 5 } },
  vivi:   { name: "ゆっくりヴィヴィ", type: "power", cost: 1, turnDmg: 5,                 img: "art/card_vivi.png",   up: { turnDmg: 7 } },
  arrow:  { name: "リニュ矢",        type: "attack", cost: 0, dmg: 4, draw: 1,            img: "art/card_arrow.png",  sfx: "rinyuya", up: { dmg: 6 } },
  zoukin: { name: "ムルゴレジル チョワヨ", type: "skill", cost: 1, cleanse: true, draw: 2, img: "art/card_zoukin.png", sfx: "zoukin", up: { cost: 0 } },
  mee:    { name: "メエ～",          type: "attack", cost: 1, dmg: 3, hits: 3, target: "random", sheepHits: 1, img: "art/card_mee.png", sfx: "sheep", up: { hits: 4 } },
  // 状態異常のカード。司祭長が攻撃するたびに山札へ入れてくる（その戦闘だけ。デッキには残らない）
  priest_card: { name: "司祭長", type: "status", cost: "✕", unusable: true, fleeting: true, img: "art/priest.webp" },
};
const START_DECK = ["strike", "strike", "strike", "strike", "strike", "defend", "defend", "defend", "defend"];
// 報酬とショップに出るカード（最初から持っている攻撃・防御は出さない）
const REWARD_POOL = ["outfit_dr", "outfit_sheep", "outfit_nepiki", "speaki_attack", "speaki_guard", "kimepose",
  "shion", "drill", "saw", "uninse", "vivi", "arrow", "zoukin", "mee"];
const WEAK_RATE = 0.75;  // 攻撃力ダウンの敵が与えるダメージの倍率
const VULN_RATE = 1.5;   // 防御ダウンの敵が受けるダメージの倍率
const TYPE_LABEL = { attack: "アタック", skill: "スキル", power: "パワー", status: "状態異常" };

// お着替え。服は1つだけで、別の服に着替えると入れ替わる。戦闘が終わると元のスピキに戻る
const PLAYER_NAME = "スピキ";
const PLAYER_IMG = "art/player.png";
const DR_VULN = 1;        // Dr.スピキ: アタックが当たった敵に付ける防御ダウン
const SHEEP_BOUNCE = 0.5; // 羊スピキ: 隣の敵へ跳ねるダメージの割合
const NEPIKI_COUNTER = 2; // ネピキ: 攻撃されるたびの反撃
const OUTFITS = {
  dr:     { name: "Dr.スピキ", img: "art/outfit_dr.png",     voice: "pon",
    passive: `アタックが当たった敵に防御ダウン${DR_VULN}`, short: `アタックで防御ダウン${DR_VULN}` },
  sheep:  { name: "羊スピキ",  img: "art/outfit_sheep.png",  voice: "sheep",
    passive: "1体を狙うアタックが、隣の敵にも半分のダメージで跳ねる", short: "アタックが隣の敵にも跳ねる" },
  nepiki: { name: "ネピキ",    img: "art/outfit_nepiki.png", voice: "neru_start",
    passive: `攻撃されるたびに反撃${NEPIKI_COUNTER}`, short: `攻撃されると反撃${NEPIKI_COUNTER}` },
};
const FORM_LABEL = { none: "着替えなし", dr: "Dr.スピキ", sheep: "羊スピキ", nepiki: "ネピキ" };

// ウニンセの盾の絵。survivors と同じく20回に1回くらい uni_yomi になる
const UNINSE_IMGS = [["art/card_uninse.png", 19], ["art/card_uni_yomi.png", 1]];

// デッキのキー（"saw" / "saw+"）からカードの中身を作る
function card(key) {
  const base = CARDS[key.replace("+", "")];
  if (!key.endsWith("+")) return base;
  const up = base.up || {};
  const c = { ...base, ...up, name: base.name + "+", upgraded: true };
  // 着替え対応カードは、服ごとの効果をそれぞれ上書きする
  if (base.forms && up.forms) {
    c.forms = Object.fromEntries(Object.entries(base.forms).map(([f, v]) => [f, { ...v, ...up.forms[f] }]));
  }
  return c;
}

// 着ている服で効果を決めたカード（戦闘中に使う・手札に出す）
function cardIn(key, outfit) {
  const c = card(key);
  if (!c.forms) return c;
  const form = outfit || "none";
  return { ...c, ...c.forms[form], form, img: form === "none" ? PLAYER_IMG : OUTFITS[form].img };
}
function cardNow(key) {
  let c = cardIn(key, battle.outfit);
  if (c.sheepHits && battle.outfit === "sheep") c = { ...c, hits: c.hits + c.sheepHits, sheepOn: true };  // メエ～
  if (battle.pWeak > 0 && c.dmg) return { ...c, dmg: Math.floor(c.dmg * WEAK_RATE), weakened: true };
  return c;
}

// 敵の行動は順番に繰り返す。HPも攻撃も、階が進んでも変わらない（後半は敵の組み合わせで難しくなる）
// atk: 攻撃 / block: 守り / pWeak・pVuln: プレイヤーに攻撃力ダウン・防御ダウンを付ける（攻撃のあとに付く）
// charge: 力をためるだけで何もしない / allyStr・allyBlock: 自分以外の味方全員に筋力・守りを配る（筋力は、もらった敵が動くと消える）
// 敵の特徴（def に書く）: skillStr = スキルを使われるたびに得る筋力（次の行動まで） / attackCard = 攻撃するたびに山札へ入れるカード
// turnStr = 動くたびに増える筋力（消えずにたまっていく）
const ENEMIES = {
  fake_speaki: {  // 殴りながら攻撃力ダウンを付けてくる
    name: "偽ｽﾋﾟｷ", img: "art/fake_speaki.png",
    hp: 15,
    moves: [{ atk: 5 }, { block: 6 }, { atk: 4, pWeak: 1 }],
  },
  speaki: {     // 脆いが殴ってばかり
    name: "スピキモドキ", img: "art/speaki_modoki.png",
    hp: 11,
    moves: [{ atk: 6 }, { atk: 4, block: 3 }],
  },
  white_tiger: {  // 1ターンためて、次のターンに大きく殴る
    name: "ホワイードタイガー", img: "art/white_tiger.webp",
    hp: 22,
    moves: [{ charge: true }, { atk: 14 }],
  },
  okurumi: {      // ジョアンのお供。自分は殴らず、ジョアンを強くする
    name: "おくるみジョアン", img: "art/okurumi.webp", small: true,  // small: 絵を半分の大きさで出す
    trait: "応援", note: "自分は攻撃しない。味方に筋力（次の攻撃が強くなる）や守りを配る",
    hp: 18,
    moves: [{ allyStr: 2 }, { allyBlock: 6 }],
  },
  joan: {
    name: "ジョアン", img: "art/boss.png", boss: true,
    with: ["okurumi", "okurumi"],  // いっしょに出るお供（ボスの左に並ぶ）。ボスを倒すと、お供もいなくなる
    hp: 125,  // お供2体がいるぶん、1体だけのとき（155）より低い。155のままだとボットのクリア率は22%だった
    // 防御ダウンを付けてから大技（17×1.5=25）。HP180・攻撃17/18 だとボットはボス戦の8割で負けた
    moves: [{ atk: 16 }, { block: 13, pVuln: 2 }, { atk: 17 }],
  },
};
// 6階から出る、決まった組み合わせの敵
// armor: 受けるダメージが1回ごとにこの数だけ減る / taunt: 生きている間、アタックのカードはこの敵にしか当たらない
// trait・note: 敵の下に出す短い名前と、マウスを乗せたときの説明
ENEMIES.joro = {  // 2体で出る
  name: "JORO", img: "art/joro.webp",
  hp: 21,  // HP24・攻撃10だと、2体で減るHPが4から14に増えて通常の敵でいちばん重くなった
  moves: [{ atk: 9 }, { atk: 5, block: 5 }],
};
ENEMIES.shellm = {       // 1体で出る。殻でダメージを減らす
  name: "シェルム", img: "art/shellm.webp", armor: 2,
  trait: "ダメージ軽減 2", note: "受けるダメージが1回ごとに2減る",
  hp: 43,
  moves: [{ atk: 11 }, { atk: 8, block: 8 }],
};
ENEMIES.tatetto = {      // アメットと組で出る。毎ターン守って、アメットをかばう
  name: "タテット", img: "art/tatetto.webp", taunt: true,
  trait: "かばう", note: "タテットがいる間、アタックのカードはタテットにしか当たらない",
  hp: 28,
  moves: [{ block: 8 }],
};
ENEMIES.ammetto = {      // 毎ターン攻撃する
  name: "アメット", img: "art/ammetto.webp",
  hp: 20,
  moves: [{ atk: 8 }],
};
const LATE_FLOOR = 5;  // この階（0始まり）から LATE_GROUPS も出る。いつもの敵と合わせて同じ確率で選ぶ
const LATE_GROUPS = [["joro", "joro"], ["shellm"], ["tatetto", "ammetto"]];

// エリート: 1体だけで出てくる強い敵。倒すと遺物が手に入る。HPはどれも50
ENEMIES.borminati = {  // スキル（防御など）を使うほど、次の攻撃が強くなる
  name: "ボルミナティ", img: "art/borminati.webp", elite: true, skillStr: 1,
  trait: "スキルで筋力+1", note: "スキルのカードを使われるたびに筋力+1（攻撃が1強くなる）。筋力は自分が動くと消える",
  hp: 50,
  moves: [{ atk: 11 }, { atk: 8, block: 10 }, { atk: 16 }],
};
ENEMIES.priest = {     // 攻撃するたびに、使えないカードを山札に混ぜてくる。絵は緑の背景ごと使う
  name: "司祭長", img: "art/priest.webp", elite: true, attackCard: "priest_card",
  trait: "司祭長カード", note: "攻撃するたびに、使えない「司祭長」のカードを山札に1枚入れてくる",
  hp: 50,
  moves: [{ atk: 12 }, { atk: 9, block: 10 }, { atk: 16 }],
};
ENEMIES.melon = {      // 守らずに殴り続け、毎ターン強くなる。長引くほど危ない
  name: "メルン", img: "art/melon.webp", elite: true, turnStr: 1,
  trait: "毎ターン筋力+1", note: "動くたびに筋力+1（攻撃が1ずつ強くなっていく）。守らない",
  hp: 50,
  moves: [{ atk: 11 }],
};
const NORMAL_ENEMIES = ["fake_speaki", "speaki", "white_tiger"];
const ELITES = ["borminati", "priest", "melon"];  // 1回の挑戦で、まだ戦っていないエリートから選ぶ
const BOSS = "joan";  // 最後に待つボス

// 遺物: 持っているだけで効く。
// starter: 初級遺物（キャラ固有）。挑戦の始めから持っていて、エリートの報酬には出ない
// 絵: かぼちゃ大好きは survivors のホバギの絵、ほかは game-icons.net のアイコンを金色にしたもの
// （art/relic_*.svg。クレジット画面に表記）。差し替えるときは img のパスを変える
const SAFETY_BELT_BLOCK = 8;   // お守りベルト: 戦闘の始めのブロック
const SEWING_BOX_BLOCK = 5;    // ちくちく裁縫セット: お着替えするたびのブロック
const PUMPKIN_EXTRA_DRAW = 2;  // かぼちゃ大好き: 最初のターンに多く引く枚数
const PILLOW_HEAL = 10;        // ふかふか枕: 休憩で多く回復するHP
const PIGGY_GOLD = 10;         // ぶたさん貯金箱: 戦闘に勝つたびのゴールド
const MAGNIFIER_VULN = 1;      // ちいさな虫めがね: 防御ダウンを付けるときに足す数
const PLASTER_HEAL = 5;        // ばんそうこう: 戦闘に勝つたびの回復
const RELICS = {
  pumpkin_love: { name: "かぼちゃ大好き", img: "art/relic_pumpkin.png", starter: true,
    desc: `初級遺物（スピキ固有）。戦闘の最初のターンに引くカード+${PUMPKIN_EXTRA_DRAW}枚` },
  safety_belt: { name: "お守りベルト",       img: "art/relic_safety_belt.svg", desc: `戦闘の始めにブロック${SAFETY_BELT_BLOCK}` },
  sewing_box:  { name: "ちくちく裁縫セット", img: "art/relic_sewing_box.svg",  desc: `お着替えするたびにブロック${SEWING_BOX_BLOCK}` },
  pillow:      { name: "ふかふか枕",         img: "art/relic_pillow.svg",      desc: `休憩で回復するHP+${PILLOW_HEAL}` },
  piggy_bank:  { name: "ぶたさん貯金箱",     img: "art/relic_piggy_bank.svg",  desc: `戦闘に勝つたびにゴールド+${PIGGY_GOLD}` },
  magnifier:   { name: "ちいさな虫めがね",   img: "art/relic_magnifier.svg",   desc: `防御ダウンを付けるとき、さらに+${MAGNIFIER_VULN}` },
  travel_bag:  { name: "おでかけカバン",     img: "art/relic_bag.svg",         desc: "戦闘の始めに、ランダムな服に着替えている" },
  plaster:     { name: "ばんそうこう",       img: "art/relic_plaster.svg",     desc: `戦闘に勝つとHPを${PLASTER_HEAL}回復` },
};
const STARTER_RELICS = ["pumpkin_love"];
const hasRelic = key => run.relics.includes(key);
// 通常戦の敵の数。1〜4階は2体、5階以降は2〜3体
const enemyCount = f => (f < 4 ? 2 : 2 + Math.floor(Math.random() * 2));
// 通常戦に出る敵の組み合わせ
function normalGroup(f) {
  const n = f >= LATE_FLOOR ? Math.floor(Math.random() * (LATE_GROUPS.length + 1)) : LATE_GROUPS.length;
  if (n < LATE_GROUPS.length) return LATE_GROUPS[n];
  return Array.from({ length: enemyCount(f) }, () => NORMAL_ENEMIES[Math.floor(Math.random() * NORMAL_ENEMIES.length)]);
}

const MAX_HP = 70;
const ENERGY = 3;
const HAND_SIZE = 5;
const FLOORS = 15;         // ボスの前にある階の数。15階は必ず休憩で、そのあとにボス戦（マップでは16列目）
const CHEST_GOLD = 40;     // 宝箱: 遺物をもう全部持っているときに、かわりに手に入るゴールド
const GOLD_MIN = 10;       // 通常戦で手に入るゴールド（GOLD_MIN〜GOLD_MAX）
const GOLD_MAX = 20;
const ELITE_GOLD_MIN = 25;  // エリート戦で手に入るゴールド
const ELITE_GOLD_MAX = 35;

// ショップ
const SHOP_CARDS = 5;       // 並べるカードの枚数（報酬と同じ種類から重ならないように選ぶ）
const SHOP_RELICS = 2;      // 並べる遺物の数（まだ持っていないものから。初級遺物は出ない）
const RELIC_PRICE = 40;     // 遺物の値段
const PRICE = { speaki_attack: 20, speaki_guard: 20, outfit_dr: 30, outfit_sheep: 30, outfit_nepiki: 30,
  saw: 30, uninse: 30, kimepose: 40, shion: 40, drill: 40, vivi: 40, arrow: 30, zoukin: 30, mee: 30 };
const REMOVE_COST = 30;     // カード削除の値段。削除するたびに REMOVE_COST_UP ずつ上がる
const REMOVE_COST_UP = 20;
const REST_HEAL = 0.3;     // 最大HPに対する割合

// ================= 状態 =================

let run;     // 1回の挑戦全体
let battle;  // 今の戦闘

function newRun() {
  const map = [];
  for (let f = 0; f < FLOORS - 1; f++) {
    // 1階は必ず戦闘。それ以外は戦闘/休憩をランダムに2つ（少なくとも1つは戦闘）
    const a = "battle";
    const b = f === 0 ? "battle" : (Math.random() < 0.5 ? "rest" : "battle");
    map.push(Math.random() < 0.5 ? [a, b] : [b, a]);
  }
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const pair = type => (Math.random() < 0.5 ? ["battle", type] : [type, "battle"]);
  // ショップは3回: 2〜3階のどこか1つ、7階、14階（ボス前の休憩の手前）が「戦闘/ショップ」
  [pick([1, 2]), 6, 13].forEach(f => { map[f] = pair("shop"); });
  // 8階（まんなか）は必ず宝箱
  map[7] = ["chest"];
  // エリートは2回: 4〜6階と9〜12階のどこか1つずつが「戦闘/エリート」。エリートは避けてもよい
  [pick([3, 4, 5]), pick([8, 9, 10, 11])].forEach(f => { map[f] = pair("elite"); });
  map.push(["rest"]);  // ボスの前は必ず休憩
  map.push(["boss"]);
  run = { version: SAVE_VERSION, hp: MAX_HP, maxHp: MAX_HP, gold: 0, removals: 0, deck: [...START_DECK], relics: [...STARTER_RELICS],
    map, floor: 0, chosen: [],
    stats: { battles: 0, kills: 0, goldEarned: 0 } };  // 結果画面に出す記録
}

// ================= 画面 =================

const $ = id => document.getElementById(id);

function show(name) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $("screen-" + name).classList.add("active");
  // タイトルは Day Life。挑戦が始まったら（マップ・戦闘・報酬・休憩・結果）City Night を流し続ける。
  // ボス戦の間だけ Dimension Crash（倒すか倒れると City Night に戻る）
  if (name === "title" || name === "credits") playBgm("title");
  else if (name === "battle" && battle.kind === "boss") playBgm("boss");
  else if (name !== "boot") playBgm("run");
  hideTip();
  if (name === "title") updateTitle();
  // デッキを見るボタンは、戦闘以外の挑戦中の画面で出す（戦闘中は山札・捨て札を押して見る）
  $("btn-deck").style.display = ["map", "reward", "rest", "shop", "chest"].includes(name) ? "" : "none";
  $("btn-menu").style.display = ["map", "battle", "reward", "rest", "shop", "chest"].includes(name) ? "" : "none";
}

// ================= BGM =================

// <audio loop> はループの継ぎ目で毎回少し途切れるので、Web Audio で曲を丸ごと展開してループさせる。
// 曲のバイト列は audio/bgm_<名前>.js（source/make_bgm_data.py で作る）に base64 で入っている。
// index.html を直接開く（file://）と fetch で .ogg を読めないため、script で読む。
// 最初に読むのはタイトルの曲だけ。残りはその後ろで順に読む（起動を待たせない）
const BGM_DATA = {};  // 名前 → base64。曲のファイルがここに入れ、展開したら消す

const BGM_VOLUME = 0.5;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const bgmGain = audioCtx.createGain();
bgmGain.connect(audioCtx.destination);

// ================= 設定（音量） =================
// bgm / se は既定の音量に対する割合（100 = 既定のまま）。ブラウザに保存しておく

const SETTINGS_KEY = "trickcal_spire_settings";
const settings = { bgm: 100, se: 100, mute: false };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}); } catch (e) { /* 保存できない環境 */ }

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* 保存できない環境 */ }
}

function applyVolume() {
  bgmGain.gain.value = settings.mute ? 0 : BGM_VOLUME * settings.bgm / 100;
}
applyVolume();
const bgmBuffers = {};  // 名前 → 展開した曲（Promise）。一度展開したら使い回す
let bgmNow = null;
let bgmSource = null;

function loadBgm(name) {
  if (!bgmBuffers[name]) {
    bgmBuffers[name] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `audio/bgm_${name}.js`;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    }).then(() => {
      const bytes = Uint8Array.from(atob(BGM_DATA[name]), ch => ch.charCodeAt(0));
      delete BGM_DATA[name];
      return audioCtx.decodeAudioData(bytes.buffer);
    });
    bgmBuffers[name].catch(() => { delete bgmBuffers[name]; });  // 読めなかったら、次に鳴らすときに読み直す
  }
  return bgmBuffers[name];
}

async function playBgm(name) {
  if (bgmNow === name) return;  // 同じ曲なら頭から流し直さない
  bgmNow = name;
  if (bgmSource) { bgmSource.stop(); bgmSource = null; }
  audioCtx.resume();  // ブラウザは一度クリックされるまで止めているので、ここで起こす
  const buffer = await loadBgm(name).catch(() => null);
  if (!buffer) {  // 読めなかった。次に同じ曲を鳴らすときに読み直せるようにしておく
    if (bgmNow === name) bgmNow = null;
    return;
  }
  if (bgmNow !== name) return;  // 展開している間に別の曲へ切り替わった
  bgmSource = audioCtx.createBufferSource();
  bgmSource.buffer = buffer;
  bgmSource.loop = true;
  bgmSource.connect(bgmGain);
  bgmSource.start();
}

// ================= 効果音 =================
// survivors の効果音はどれもキャラのセリフ（1〜3.5秒）なので、重ねすぎないように間引く。
// 溢れたぶんは鳴らさない（遅れてしゃべると何の音か分からなくなる）

const SFX_VOLUME = 0.8;    // BGM(0.5) より約6dB上。survivors の BGM と効果音の差に合わせた
const SFX_MAX_VOICES = 2;  // 同時に鳴らすセリフの上限
const HIT_VOICES = ["uaa", "aau", "deruzibazeyo"];  // 被弾したときに毎回1つ引く
const SFX_FILES = ["shion", "drill", "sawnanda", "uninse", "vivi", "rinyuya", "zoukin", "ijimenunde", "pon", "sheep", "neru_start", ...HIT_VOICES];
const sfxBank = Object.fromEntries(SFX_FILES.map(n => {
  const a = new Audio(`audio/sfx/${n}.mp3`);
  a.preload = "auto";
  return [n, a];
}));
let voices = [];  // 鳴っている音 { group, audio }

// group が同じ音は、前のが鳴り終わるまで重ねない（被弾の声3種は1つの group にまとめる）
function playSfx(name, group = name) {
  voices = voices.filter(v => !v.audio.paused && !v.audio.ended);
  if (voices.length >= SFX_MAX_VOICES || voices.some(v => v.group === group)) return;
  const volume = settings.mute ? 0 : SFX_VOLUME * settings.se / 100;
  if (volume <= 0) return;
  const a = sfxBank[name].cloneNode();
  a.volume = volume;
  a.play().catch(() => {});
  voices.push({ group, audio: a });
}

// ---- 短い効果音（打撃・盾など。効果音ラボの音） ----
// 声（上の playSfx）とは別枠で鳴らす。声の「同時2本まで」には数えない。
// ファイルは audio/sfx/ に、効果音ラボの名前のまま置く（置いていない音は鳴らないだけで、エラーにはならない）。
// 元のファイルは source/sfx_lab/ にあり、audio/sfx/ のものは大きさを -16 LUFS にそろえてある
const SE = {
  hit: "blow1",                // 自分の攻撃が当たった
  block: "shield1",            // ブロックを得た
  guard: "punch-stop1",        // 攻撃がブロックで全部防がれた（自分でも敵でも）
  defeat: "down1",             // 敵を倒した
  enemyHit: "punch-heavy1",    // 敵の攻撃を受けた
  debuff: "magic-gravity1",    // 状態異常（攻撃力ダウン・防御ダウン）が付いた
  enemyPower: "magic-charge1", // 敵の特殊な行動（力をためる・筋力が上がる・司祭長カードなど）
};
const SE_VOLUME = 0.6;  // 声（SFX_VOLUME）より少し小さく
const SE_GAP_MS = 80;   // 同じ音はこの間隔より詰めて鳴らさない（連続攻撃で音が重なって割れるのを防ぐ）
const seBank = Object.fromEntries(Object.entries(SE).map(([key, file]) => {
  const a = new Audio(`audio/sfx/${file}.mp3`);
  a.preload = "auto";
  return [key, a];
}));
const seLast = {};  // 音ごとの、最後に鳴らした時刻

function playSe(key) {
  const volume = settings.mute ? 0 : SE_VOLUME * settings.se / 100;
  const now = performance.now();
  if (volume <= 0 || now - (seLast[key] || -SE_GAP_MS) < SE_GAP_MS) return;
  seLast[key] = now;
  const a = seBank[key].cloneNode();
  a.volume = Math.min(1, volume);
  a.play().catch(() => {});
}

// 倒れたときの声。一度きりなので、ほかの声を止めてでも必ず鳴らす
function playDeathVoice() {
  voices.forEach(v => v.audio.pause());
  voices = [];
  playSfx("ijimenunde");
}

function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  $("stage").style.transform = `translate(-50%, -50%) scale(${s})`;
}
addEventListener("resize", fitStage);
fitStage();

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function descOf(c) {
  const lines = [];
  if (c.wear) lines.push(`${OUTFITS[c.wear].name}に着替える`, `着ている間: ${OUTFITS[c.wear].short}`);
  if (c.vulnAll) lines.push(`敵全員に防御ダウン${c.vulnAll}`);
  if (c.dmg) {
    const who = c.target === "all" ? "敵全員に" : c.target === "front" ? "先頭の敵に" : c.target === "random" ? "ランダムな敵に" : "";
    lines.push(`${who}${c.dmg}${c.weakened ? "▼" : ""}ダメージ${c.hits > 1 ? `×${c.hits}` : ""}`);
    if (c.sheepHits) lines.push(c.sheepOn ? `（羊スピキで+${c.sheepHits}回）` : `羊スピキなら+${c.sheepHits}回`);
    if (c.pierce) lines.push("後ろの敵にも当たる");
  }
  if (c.dmgFromBlock) lines.push("今のブロックと同じだけダメージ");
  if (c.block) lines.push(`ブロック${c.block}`);
  if (c.blockNext) lines.push(`次のターンもブロック${c.blockNext}`);
  if (c.weak) lines.push(`攻撃力ダウン${c.weak}`);
  if (c.vuln) lines.push(`防御ダウン${c.vuln}`);
  if (c.thorns) lines.push(`攻撃されると反撃${c.thorns}`);
  if (c.turnDmg) lines.push(`毎ターン、ランダムな敵に${c.turnDmg}ダメージ`);
  if (c.cleanse) lines.push("自分の攻撃力ダウン・防御ダウンを消す");
  if (c.draw) lines.push(`カードを${c.draw}枚引く`);
  if (c.unusable) lines.push("使えない");
  if (c.fleeting) lines.push("手札に残すとターン終了時に消える");
  return lines.join("<br>");
}

// ---- カードの説明（マウスを乗せると出る） ----
// 着替え対応カードは服ごとの効果を全部、お着替えは常時効果を出す
function tipOf(c, inBattle) {
  const rows = [];
  if (c.forms) {
    const now = inBattle ? (battle.outfit || "none") : null;
    for (const f of Object.keys(FORM_LABEL)) {
      rows.push(`<div class="tip-row${f === now ? " now" : ""}"><b>${FORM_LABEL[f]}</b>${descOf(c.forms[f]).replace(/<br>/g, "、")}</div>`);
    }
  }
  if (c.wear) {
    rows.push(`<div class="tip-row"><b>${OUTFITS[c.wear].name}の常時効果</b>${OUTFITS[c.wear].passive}</div>`);
    rows.push(`<div class="tip-note">服は1つだけ。別の服に着替えると入れ替わり、戦闘が終わると${PLAYER_NAME}に戻る</div>`);
  }
  const text = rows.join("") + descOf(c);
  if (text.includes("攻撃力ダウン")) {
    rows.push(`<div class="tip-note">攻撃力ダウン: 与えるダメージが0.75倍。敵のものは敵が動くたび、自分のものは自分のターンが終わるたびに1減る</div>`);
  }
  if (text.includes("防御ダウン")) {
    rows.push(`<div class="tip-note">防御ダウン: 受けるダメージが1.5倍。敵のものは敵が動くたび、自分のものは自分のターンが終わるたびに1減る</div>`);
  }
  return rows.join("");
}

function showTip(el, html) {
  const tip = $("tip");
  tip.innerHTML = html;
  tip.classList.add("show");
  const s = $("stage").getBoundingClientRect(), scale = s.width / 1280;
  const r = el.getBoundingClientRect();
  const x = (r.right - s.left) / scale + 10, y = (r.top - s.top) / scale;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = (x + w > 1270 ? (r.left - s.left) / scale - w - 10 : x) + "px";
  tip.style.top = Math.max(10, Math.min(y, 710 - h)) + "px";
}

function hideTip() {
  $("tip").classList.remove("show");
}

function pickWeighted(list) {
  let r = Math.random() * list.reduce((t, [, w]) => t + w, 0);
  for (const [v, w] of list) if ((r -= w) < 0) return v;
  return list[0][0];
}

// カードを並べる。同じカードは1枚にまとめて枚数を出し、並びは CARDS の順（強化前→強化後）
function cardGrid(box, keys, onPick) {
  const order = Object.keys(CARDS);
  const rank = k => order.indexOf(k.replace("+", "")) * 2 + (k.endsWith("+") ? 1 : 0);
  const counts = {};
  keys.forEach(k => { counts[k] = (counts[k] || 0) + 1; });
  box.innerHTML = "";
  Object.keys(counts).sort((a, b) => rank(a) - rank(b)).forEach(key => {
    const el = cardEl(key);
    if (counts[key] > 1) el.insertAdjacentHTML("beforeend", `<div class="count">×${counts[key]}</div>`);
    if (onPick) el.onclick = () => onPick(key);
    box.appendChild(el);
  });
}

// デッキ・山札・捨て札の中身を見る（重ねて出す。閉じると元の画面のまま）
function showPile(title, keys) {
  $("deck-view-title").textContent = `${title}　${keys.length}枚`;
  cardGrid($("deck-view-cards"), keys);
  if (keys.length === 0) $("deck-view-cards").textContent = "カードがありません";
  $("deck-view").classList.add("show");
}

// inBattle なら今の服で効果を決めて出す。そうでなければ「着替えなし」の効果と、服で変わることを出す
function cardEl(key, inBattle = false) {
  const c = inBattle ? cardNow(key) : card(key);
  const el = document.createElement("div");
  el.className = "card " + c.type + (c.upgraded ? " upgraded" : "") + (c.name.length >= 9 ? " long-name" : "");
  const typeText = TYPE_LABEL[c.type] + (c.form ? `・${FORM_LABEL[c.form]}` : "");
  const desc = c.forms && !inBattle
    ? `${descOf(c.forms.none)}<br><span class="forms-note">お着替えで効果が変わる</span>`
    : descOf(c);
  el.innerHTML = `<div class="cost">${c.cost}</div><div class="title">${c.name}</div>
    <div class="art"><img src="${c.img}" alt=""></div>
    <div class="type">${typeText}</div>
    <div class="desc">${desc}</div>`;
  const tip = tipOf(c, inBattle);
  if (tip) {
    el.addEventListener("mouseenter", () => { if (!drag) showTip(el, tip); });
    el.addEventListener("mouseleave", hideTip);
  }
  return el;
}

// ================= マップ =================

const NODE_LABEL = { battle: "⚔ 戦闘", elite: "💀 エリート", rest: "🔥 休憩", shop: "💰 ショップ", chest: "🎁 宝箱", boss: "👑 ボス" };

function showMap() {
  saveRun();  // マップに戻るたびに保存する
  renderRelics("map-relics");
  $("map-hp").textContent = `HP ${run.hp}/${run.maxHp}`;
  $("map-deck").textContent = `デッキ ${run.deck.length}枚`;
  $("map-gold").textContent = `ゴールド ${run.gold}`;
  const map = $("map");
  map.innerHTML = "";
  run.map.forEach((nodes, f) => {
    // 階ごとに1列。左から右へ進む
    const col = document.createElement("div");
    col.className = "floor";
    col.innerHTML = `<div class="floor-no">${floorName(f)}</div>`;
    const row = document.createElement("div");
    row.className = "floor-nodes";
    col.appendChild(row);
    nodes.forEach((type, i) => {
      const n = document.createElement("div");
      n.className = "node";
      n.innerHTML = NODE_LABEL[type].replace(" ", "<br>");  // 15列を並べるので、絵文字と名前を2段にする
      if (run.chosen[f] === i) n.classList.add("chosen");
      if (f === run.floor) {
        n.classList.add("selectable");
        n.onclick = () => enterNode(type, i);
      }
      row.appendChild(n);
    });
    map.appendChild(col);
  });
  show("map");
}

function enterNode(type, i) {
  run.chosen[run.floor] = i;
  if (type === "rest") return showRest();
  if (type === "shop") return showShop();
  if (type === "chest") return showChest();
  startBattle(type === "boss" ? "boss" : type === "elite" ? "elite" : "normal");
}

// 階の呼び名。1〜15階のあとはボス
const floorName = f => (f < FLOORS ? `${f + 1}階` : "ボス");

function nextFloor() {
  run.floor++;
  showMap();
}

// ================= 宝箱 =================
// まだ持っていない遺物を1つ手に入れる。全部持っていたら、かわりにゴールド

function showChest() {
  const r = RELICS[gainRelic()];
  $("chest-relic").innerHTML = r ? `<img src="${r.img}" alt=""><div><b>遺物「${r.name}」を手に入れた</b><br>${r.desc}</div>` : "";
  $("chest-text").textContent = r ? "" : `遺物はもう全部持っている。かわりにゴールド ${CHEST_GOLD} を手に入れた`;
  if (!r) {
    run.gold += CHEST_GOLD;
    run.stats.goldEarned += CHEST_GOLD;
  }
  show("chest");
}

// ================= ショップ =================
// カードを買う（何枚でも）/ 遺物を買う / デッキからカードを1枚削除する（1回の来店で1回まで）

let shop;  // { items: [{ key, sold }], relics: [{ key, sold }], removed }

function showShop() {
  shop = {
    items: shuffle([...REWARD_POOL]).slice(0, SHOP_CARDS).map(key => ({ key, sold: false })),
    relics: shuffle(relicPool()).slice(0, SHOP_RELICS).map(key => ({ key, sold: false })),
    removed: false,
  };
  renderShop("buy");
  show("shop");
}

const removeCost = () => REMOVE_COST + run.removals * REMOVE_COST_UP;

// 遺物の棚。絵・名前・効果・値段を横に並べる
function renderShopRelics() {
  const box = $("shop-relics");
  box.innerHTML = "";
  shop.relics.forEach(item => {
    const r = RELICS[item.key];
    const el = document.createElement("div");
    el.className = "shop-relic";
    el.innerHTML = `<img src="${r.img}" alt=""><div class="info"><b>${r.name}</b><br>${r.desc}</div>
      <div class="price">${item.sold ? "購入済み" : `💰 ${RELIC_PRICE}`}</div>`;
    if (item.sold || run.gold < RELIC_PRICE) el.classList.add("disabled");
    else el.onclick = () => {
      run.gold -= RELIC_PRICE;
      run.relics.push(item.key);
      item.sold = true;
      renderShop("buy");
    };
    box.appendChild(el);
  });
}

function renderShop(part) {
  $("shop-gold").textContent = `💰 ゴールド ${run.gold}　デッキ ${run.deck.length}枚`;
  $("shop-buy").style.display = part === "buy" ? "" : "none";
  $("shop-remove").style.display = part === "remove" ? "" : "none";
  if (part === "buy") {
    const box = $("shop-cards");
    box.innerHTML = "";
    shop.items.forEach(item => {
      const price = PRICE[item.key];
      const wrap = document.createElement("div");
      wrap.className = "shop-item";
      const el = cardEl(item.key);
      const tag = document.createElement("div");
      tag.className = "price";
      tag.textContent = item.sold ? "購入済み" : `💰 ${price}`;
      if (item.sold || run.gold < price) wrap.classList.add("disabled");
      else el.onclick = () => {
        run.gold -= price;
        run.deck.push(item.key);
        item.sold = true;
        renderShop("buy");
      };
      wrap.append(el, tag);
      box.appendChild(wrap);
    });
    renderShopRelics();
    const cost = removeCost();
    $("btn-remove").textContent = shop.removed ? "カード削除（済み）" : `カード削除（💰 ${cost}）`;
    $("btn-remove").disabled = shop.removed || run.gold < cost || run.deck.length <= 1;
    return;
  }
  // 削除するカードを選ぶ
  cardGrid($("remove-cards"), run.deck, key => {
    run.gold -= removeCost();
    run.removals++;
    run.deck.splice(run.deck.indexOf(key), 1);
    shop.removed = true;
    renderShop("buy");
  });
}

// ================= 休憩 =================

// 休憩で回復するHP（ふかふか枕で増える）
const restHealAmount = () => Math.floor(run.maxHp * REST_HEAL) + (hasRelic("pillow") ? PILLOW_HEAL : 0);

// 休む（HP回復）か、カードを1枚強化するかを選ぶ
function showRest() {
  const heal = restHealAmount();
  $("rest-text").textContent = `HP ${run.hp}/${run.maxHp}　休むか、カードを1枚強化するか選ぶ`;
  $("btn-heal").textContent = `休む（HP+${heal}）`;
  $("btn-upgrade").disabled = !run.deck.some(k => !k.endsWith("+"));
  showRestPart("choices");
  show("rest");
}

function showRestPart(part) {
  $("rest-choices").style.display = part === "choices" ? "" : "none";
  $("rest-upgrade").style.display = part === "upgrade" ? "" : "none";
  $("btn-rest").style.display = part === "done" ? "" : "none";
}

function restHeal() {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + restHealAmount());
  $("rest-text").textContent = `HPが ${run.hp - before} 回復した（${run.hp}/${run.maxHp}）`;
  showRestPart("done");
}

function restUpgradeList() {
  const box = $("upgrade-cards");
  box.innerHTML = "";
  // 同じカードは1枚だけ並べる
  [...new Set(run.deck.filter(k => !k.endsWith("+")))].forEach(key => {
    const el = cardEl(key);
    el.onclick = () => {
      run.deck[run.deck.indexOf(key)] = key + "+";
      $("rest-text").textContent = `${card(key).name} を強化した`;
      showRestPart("done");
    };
    box.appendChild(el);
  });
  $("rest-text").textContent = "強化するカードを選ぶ";
  showRestPart("upgrade");
}

// ================= 戦闘 =================

// この挑戦でまだ戦っていないエリートから1体選ぶ（全部戦っていたら全員から）
function pickElite() {
  run.elitesSeen = run.elitesSeen || [];  // 古い保存には無い
  const left = ELITES.filter(k => !run.elitesSeen.includes(k));
  const list = left.length ? left : ELITES;
  const key = list[Math.floor(Math.random() * list.length)];
  run.elitesSeen.push(key);
  return key;
}

// kind: "normal" / "elite" / "boss"
function startBattle(kind) {
  const f = run.floor;
  // お供を左に、ボスを右端に並べる
  const kinds = kind === "boss" ? [...(ENEMIES[BOSS].with || []), BOSS] : kind === "elite" ? [pickElite()]
    : normalGroup(f);
  const enemies = kinds.map((kind, i) => {
    const def = ENEMIES[kind];
    const hp = def.hp;
    // 行動の開始位置をずらして、全員が同じターンに殴ってこないようにする。ためる敵とボスは必ず最初の行動から始める
    const moveIdx = def.moves[0].charge || def.boss ? 0 : i;
    return { def, hp, maxHp: hp, block: 0, weak: 0, vuln: 0, moves: def.moves, moveIdx, str: 0, el: null };
  });
  battle = {
    kind,
    enemies,
    block: 0, energy: ENERGY,
    thorns: 0,     // ウニンセの反撃
    vivi: [],      // 場に出したヴィヴィのダメージ
    outfit: null,  // 着ている服（OUTFITS のキー）。戦闘ごとに元に戻る
    blockNext: 0,  // 次のターンの始めに得るブロック
    pWeak: 0,      // プレイヤーの攻撃力ダウン（アタックのダメージが WEAK_RATE 倍）
    pVuln: 0,      // プレイヤーの防御ダウン（受けるダメージが VULN_RATE 倍）。どちらも自分のターンが終わると1減る
    draw: shuffle([...run.deck]), hand: [], discard: [],
    selected: -1,  // 狙いを選んでいる手札の番号
    turn: 0,       // 何ターン目か
    busy: false,
  };

  const box = $("enemies");
  box.innerHTML = "";
  enemies.forEach((e, i) => {
    const el = document.createElement("div");
    el.className = "unit enemy" + (e.def.boss ? " boss" : "") + (e.def.elite ? " elite" : "") + (e.def.small ? " small" : "");
    el.dataset.i = i;
    el.innerHTML = `<div class="intent"></div><img src="${e.def.img}" alt="">
      <div class="bar"><div class="fill"></div><span class="label"></span></div><div class="block"></div>
      <div class="status"></div>`;
    el.onclick = () => chooseTarget(i);
    // 狙いを選んでいる間・ドラッグ中は出さない（となりの敵が説明で隠れるため）
    el.addEventListener("mouseenter", () => { if (!drag && battle.selected < 0 && e.hp > 0) showTip(el, enemyTip(e)); });
    el.addEventListener("mouseleave", hideTip);
    box.appendChild(el);
    e.el = el;
  });
  setOutfit(null);
  // 前の戦闘の最後の動き（攻撃・被弾）が、画面を出し直したときにもう一度流れないようにする
  $("player").classList.remove("lunge", "hit");
  if (hasRelic("safety_belt")) battle.blockNext += SAFETY_BELT_BLOCK;  // 最初のターンの始めに付く
  if (hasRelic("travel_bag")) {  // おでかけカバン: ランダムな服に着替えて始まる
    const keys = Object.keys(OUTFITS);
    setOutfit(keys[Math.floor(Math.random() * keys.length)]);
    if (hasRelic("sewing_box")) battle.blockNext += SEWING_BOX_BLOCK;
  }
  renderRelics("battle-relics");
  $("battle-floor").textContent = floorName(f);
  $("battle-gold").textContent = `ゴールド ${run.gold}`;
  show("battle");
  startPlayerTurn();
}

const alive = () => battle.enemies.filter(e => e.hp > 0);

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (battle.draw.length === 0) {
      if (battle.discard.length === 0) break;
      battle.draw = shuffle(battle.discard);
      battle.discard = [];
    }
    battle.hand.push(battle.draw.pop());
  }
}

// 服を着替える（null で元のスピキ）。絵と名前が変わる
// 着替えるときは絵を横にくるくる回し、真横を向いて細くなった瞬間に新しい服の絵へ差し替える。
// SPIN_SWAP_MS は style.css の spin（0.6秒で2回転・等速）で 450°（2度目の真横）になる時刻
const SPIN_SWAP_MS = 375;
let spinTimer = null;

function setOutfit(outfit) {
  battle.outfit = outfit;
  const img = outfit ? OUTFITS[outfit].img : PLAYER_IMG;
  const name = outfit ? OUTFITS[outfit].name : PLAYER_NAME;
  clearTimeout(spinTimer);
  if (!outfit) {  // 戦闘の始めにスピキへ戻すときは回さない
    $("player-img").classList.remove("spin");
    $("player-img").src = img;
    $("player-name").textContent = name;
    return;
  }
  restartAnim($("player-img"), "spin");
  spinTimer = setTimeout(() => {
    $("player-img").src = img;
    $("player-name").textContent = name;
  }, SPIN_SWAP_MS);
  playSfx(OUTFITS[outfit].voice);
}

function startPlayerTurn() {
  battle.block = battle.blockNext;
  battle.blockNext = 0;
  battle.thorns = 0;
  $("uni-shield").classList.remove("show");
  // ヴィヴィ: 1枚ごとにランダムな敵へ落ちてくる
  for (const dmg of battle.vivi) {
    const targets = alive();
    if (targets.length === 0) break;
    damageEnemy(targets[Math.floor(Math.random() * targets.length)], dmg);
    playSfx("vivi");
  }
  if (battle.vivi.length && alive().length === 0) {
    render();
    return winBattle();
  }
  battle.energy = ENERGY;
  battle.turn++;
  const extra = battle.turn === 1 && hasRelic("pumpkin_love") ? PUMPKIN_EXTRA_DRAW : 0;  // かぼちゃ大好き
  drawCards(HAND_SIZE + extra);
  battle.busy = false;
  render();
}

// 手札をクリック: アタックで敵が2体以上なら狙いを選ぶ状態にする。それ以外はすぐ使う
function clickCard(index) {
  if (battle.busy) return;
  const c = cardNow(battle.hand[index]);
  if (!canPlay(c)) return;
  if (battle.selected === index) return cancelTarget();
  const targets = targetable();
  if (needsTarget(c) && targets.length > 1) {
    battle.selected = index;
    render();
    return;
  }
  // 選んでいたアタックがあれば取り消す（手札の番号がずれて別のカードが出るのを防ぐ）
  battle.selected = -1;
  playCard(index, battle.enemies.indexOf(targets[0]));
}

// 今使えるか（エネルギーが足りるか）
const canPlay = c => !c.unusable && c.cost <= battle.energy;

// ダメージを与えるカードか / 狙う敵を選ぶカードか（全体・先頭のカードは選ばない）
const dealsDamage = c => !!c.dmg || !!c.dmgFromBlock;
const needsTarget = c => dealsDamage(c) && !c.target;

function chooseTarget(enemyIndex) {
  if (battle.selected < 0 || battle.enemies[enemyIndex].hp <= 0) return;
  const index = battle.selected;
  battle.selected = -1;
  playCard(index, enemyIndex);
}

function cancelTarget() {
  if (!battle || battle.selected < 0) return;
  battle.selected = -1;
  render();
}

function playCard(index, enemyIndex) {
  const id = battle.hand[index];
  const c = cardNow(id);
  battle.energy -= c.cost;
  battle.hand.splice(index, 1);
  if (c.sfx) playSfx(c.sfx);
  if (c.type === "skill") {  // ボルミナティ
    const gainers = alive().filter(e => e.def.skillStr);
    gainers.forEach(e => { e.str += e.def.skillStr; });
    if (gainers.length) playSe("enemyPower");
  }
  if (c.block) { battle.block += c.block; playSe("block"); }
  if (c.blockNext) battle.blockNext += c.blockNext;
  if (c.wear) {
    setOutfit(c.wear);
    if (hasRelic("sewing_box")) battle.block += SEWING_BOX_BLOCK;
  }
  if (c.vulnAll) alive().forEach(e => addVuln(e, c.vulnAll));
  if (c.thorns) battle.thorns += c.thorns;
  if (c.uniShield) {
    const shield = $("uni-shield");
    if (!shield.classList.contains("show")) {
      shield.querySelector("img").src = pickWeighted(UNINSE_IMGS);
      shield.classList.add("show");
    }
  }
  if (c.turnDmg) battle.vivi.push(c.turnDmg);
  if (dealsDamage(c)) {
    restartAnim($("player"), "lunge");
    const dmg = c.dmgFromBlock ? battle.block : c.dmg;
    // 羊スピキ: 1体を狙うアタックは、隣の敵にも跳ねる
    const bounce = battle.outfit === "sheep" && c.target !== "all" && !taunter();
    const hitOnce = e => {
      damageEnemy(e, dmg);
      if (bounce) {
        const next = neighborOf(e);
        if (next) damageEnemy(next, Math.floor(dmg * SHEEP_BOUNCE));
      }
    };
    const touched = new Set();  // 当てた敵（当てたあとの状態異常は1体につき1回）
    if (c.target === "random") {  // メエ～: 1回ごとに、狙える敵からランダムに選ぶ
      for (let h = 0; h < c.hits; h++) {
        const list = targetable();
        if (list.length === 0) break;
        const e = list[Math.floor(Math.random() * list.length)];
        hitOnce(e);
        touched.add(e);
      }
    } else {
      for (const e of hitTargets(c, enemyIndex)) {
        for (let h = 0; h < (c.hits || 1); h++) {
          if (e.hp <= 0) break;
          hitOnce(e);
        }
        touched.add(e);
      }
    }
    for (const e of touched) {
      if (e.hp > 0) {
        if (c.weak) { e.weak += c.weak; playSe("debuff"); }
        if (c.vuln) addVuln(e, c.vuln);
        if (battle.outfit === "dr" && c.type === "attack") addVuln(e, DR_VULN);  // Dr.スピキ
      }
    }
  }
  if (c.cleanse) { battle.pWeak = 0; battle.pVuln = 0; }
  if (c.draw) drawCards(c.draw);
  // パワーは場に残るので捨て札に行かない。引いたあとに捨てる（使ったカードをその場で引き直さない）
  if (c.type !== "power") battle.discard.push(id);
  render();
  if (alive().length === 0) winBattle();
}

// かばう敵（タテット）。生きている間、アタックのカードはこの敵にしか当たらない（全体・貫通・跳ねる分も）
const taunter = () => alive().find(e => e.def.taunt) || null;
// アタックのカードで狙える敵
const targetable = () => (taunter() ? [taunter()] : alive());

// カードの狙い方から、当たる敵の一覧を出す
function hitTargets(c, enemyIndex) {
  if (taunter()) return [taunter()];
  if (c.target === "all") return alive();
  if (c.target === "front") return [alive()[0]];
  const list = [battle.enemies[enemyIndex]];
  if (c.pierce) {
    const behind = battle.enemies.slice(enemyIndex + 1).find(e => e.hp > 0);
    if (behind) list.push(behind);
  }
  return list;
}

// 防御ダウンを付ける（ちいさな虫めがねで1多く付く）
function addVuln(e, n) {
  e.vuln += n + (hasRelic("magnifier") ? MAGNIFIER_VULN : 0);
  playSe("debuff");
}

// 隣の生きている敵（右を先に見て、いなければ左）
function neighborOf(e) {
  const i = battle.enemies.indexOf(e);
  return battle.enemies.slice(i + 1).find(x => x.hp > 0)
    || battle.enemies.slice(0, i).reverse().find(x => x.hp > 0) || null;
}

function restartAnim(el, cls) {
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
}

function applyDamage(target, amount) {
  const absorbed = Math.min(target.block, amount);
  target.block -= absorbed;
  return amount - absorbed;
}

// 今の行動（予告している行動）
const moveOf = e => e.moves[e.moveIdx % e.moves.length];

function damageEnemy(e, amount) {
  if (e.vuln > 0) amount = Math.floor(amount * VULN_RATE);  // 防御ダウン
  if (e.def.armor) amount = Math.max(0, amount - e.def.armor);  // シェルムの殻
  const dealt = applyDamage(e, amount);
  const wasAlive = e.hp > 0;
  e.hp = Math.max(0, e.hp - dealt);
  if (wasAlive && e.hp === 0) {
    run.stats.kills++;
    if (e.def.boss) battle.enemies.forEach(x => { x.hp = 0; });  // ボスが倒れたら、お供もいなくなる
  }
  popNumber(e.el, dealt === 0 && amount > 0 ? "ブロック" : dealt, "#ffd2d2");
  if (wasAlive && e.hp === 0) playSe("defeat");
  else if (dealt > 0) playSe("hit");
  else if (amount > 0) playSe("guard");
}

function damagePlayer(amount) {
  const target = { block: battle.block };
  const dealt = applyDamage(target, amount);
  battle.block = target.block;
  run.hp = Math.max(0, run.hp - dealt);
  popNumber($("player"), dealt > 0 ? dealt : "ブロック", "#ffd2d2");
  playSe(dealt > 0 ? "enemyHit" : "guard");
  if (dealt > 0 && run.hp > 0) playSfx(HIT_VOICES[Math.floor(Math.random() * HIT_VOICES.length)], "hit");
}

function popNumber(unitEl, text, color) {
  restartAnim(unitEl, "hit");
  const r = unitEl.getBoundingClientRect(), s = $("stage").getBoundingClientRect();
  const scale = s.width / 1280;
  const f = document.createElement("div");
  f.className = "float";
  f.textContent = text;
  f.style.color = color;
  f.style.left = ((r.left - s.left) / scale + r.width / scale / 2 - 20) + "px";
  f.style.top = ((r.top - s.top) / scale + 40) + "px";
  $("stage").appendChild(f);
  setTimeout(() => f.remove(), 800);
}

const wait = ms => new Promise(r => setTimeout(r, ms));

async function endTurn() {
  if (battle.busy) return;
  const b = battle;  // 途中でタイトルに戻ったら（b.aborted）、ここで止める
  battle.busy = true;
  battle.selected = -1;
  if (battle.pWeak > 0) battle.pWeak--;
  if (battle.pVuln > 0) battle.pVuln--;
  battle.discard.push(...battle.hand.filter(k => !card(k).fleeting));  // 司祭長カードは消える
  battle.hand = [];
  render();

  // 敵のターン: 生きている敵が1体ずつ、ブロックが切れてから予告どおりに動く
  // 応援する敵は、並びに関係なく最後に動く（配った筋力・守りが、次のプレイヤーのターンの予告に出るように）
  const supports = e => e.moves.some(m => m.allyStr || m.allyBlock);
  for (const e of alive().sort((a, b) => supports(a) - supports(b))) {
    e.block = 0;
    await wait(350);
    if (b.aborted) return;
    const m = moveOf(e);
    if (m.charge || m.allyStr || m.allyBlock || e.def.turnStr) playSe("enemyPower");  // 力をためる・応援・メルンの筋力
    if (m.block) e.block += m.block;
    if (m.atk) {
      restartAnim(e.el, "lunge");
      damagePlayer(atkOf(e, m));
      const counter = battle.thorns + (battle.outfit === "nepiki" ? NEPIKI_COUNTER : 0);  // ネピキ
      if (counter > 0) damageEnemy(e, counter);
      // 司祭長: 山札のどこかに1枚混ぜる
      if (e.def.attackCard) {
        battle.draw.splice(Math.floor(Math.random() * (battle.draw.length + 1)), 0, e.def.attackCard);
        playSe("enemyPower");
      }
    }
    e.str = e.def.turnStr ? e.str + e.def.turnStr : 0;  // 筋力は動くと消える。メルンだけは消えずに増えていく
    // 応援: 自分以外の味方に配る。配られた筋力・守りは、その敵が次に動くまで残る（予告にも出る）
    if (m.allyStr) alive().forEach(a => { if (a !== e && a.moves.some(x => x.atk)) a.str += m.allyStr; });  // 殴らない敵には配らない
    if (m.allyBlock) alive().forEach(a => { if (a !== e) a.block += m.allyBlock; });
    if (m.pWeak) battle.pWeak += m.pWeak;
    if (m.pVuln) battle.pVuln += m.pVuln;
    if (m.pWeak || m.pVuln) playSe("debuff");
    e.moveIdx++;
    if (e.weak > 0) e.weak--;  // 攻撃力ダウン・防御ダウンは敵が1回動くと1減る
    if (e.vuln > 0) e.vuln--;
    render();
    if (run.hp <= 0) break;
  }
  await wait(500);
  if (b.aborted) return;

  if (run.hp <= 0) return showResult(false);
  if (alive().length === 0) return winBattle();  // 反撃で全滅した
  startPlayerTurn();
}

function winBattle() {
  const b = battle;
  b.busy = true;
  run.stats.battles++;
  setTimeout(() => {
    if (b.aborted) return;
    if (b.kind === "boss") return showResult(true);
    const elite = b.kind === "elite";
    const [lo, hi] = elite ? [ELITE_GOLD_MIN, ELITE_GOLD_MAX] : [GOLD_MIN, GOLD_MAX];
    const gold = lo + Math.floor(Math.random() * (hi - lo + 1)) + (hasRelic("piggy_bank") ? PIGGY_GOLD : 0);
    run.gold += gold;
    run.stats.goldEarned += gold;
    const before = run.hp;
    if (hasRelic("plaster")) run.hp = Math.min(run.maxHp, run.hp + PLASTER_HEAL);
    showReward(gold, elite ? gainRelic() : null, run.hp - before);
  }, 600);
}

// まだ持っていない遺物（初級遺物は除く）。エリートの報酬とショップの棚はここから選ぶ
const relicPool = () => Object.keys(RELICS).filter(k => !hasRelic(k) && !RELICS[k].starter);

// まだ持っていない遺物を1つ手に入れる。全部持っていたら null
function gainRelic() {
  const left = relicPool();
  if (left.length === 0) return null;
  const key = left[Math.floor(Math.random() * left.length)];
  run.relics.push(key);
  return key;
}

// 持っている遺物を上のバーに並べる。マウスを乗せると効果が出る
function renderRelics(id) {
  const box = $(id);
  box.innerHTML = "";
  run.relics.forEach(key => {
    const r = RELICS[key];
    const img = document.createElement("img");
    img.className = "relic-icon";
    img.src = r.img;
    img.alt = r.name;
    img.addEventListener("mouseenter", () => showTip(img, `<div class="tip-row"><b>${r.name}</b>${r.desc}</div>`));
    img.addEventListener("mouseleave", hideTip);
    box.appendChild(img);
  });
}

// ================= ドラッグで使う =================
// カードを敵の上へ持っていって離すと、その敵に使う。
// 狙いの要らないカード（スキル・全体・先頭）は、手札より上で離せば使う。
// 動かさずに離したときはクリックと同じ（狙いを選ぶ状態になる）

const DRAG_START = 8;   // これ以上動いたらドラッグとみなす（画面のpx）
const PLAY_LINE = 470;  // ステージ座標でこれより上で離したら「場に出した」とみなす
let drag = null;        // { index, x0, y0, src, ghost }

function stagePoint(ev) {
  const s = $("stage").getBoundingClientRect(), scale = s.width / 1280;
  return { x: (ev.clientX - s.left) / scale, y: (ev.clientY - s.top) / scale };
}

// 指の下にいる生きた敵の番号。いなければ -1
function enemyAt(ev) {
  const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".enemy");
  if (!el) return -1;
  const i = Number(el.dataset.i);
  return battle.enemies[i].hp > 0 ? i : -1;
}

function clearDropTarget() {
  document.querySelectorAll(".enemy.drop-target").forEach(el => el.classList.remove("drop-target"));
}

function onCardDown(ev, index) {
  if (battle.busy || ev.button !== 0) return;
  ev.preventDefault();
  hideTip();
  drag = { index, x0: ev.clientX, y0: ev.clientY, src: ev.currentTarget, ghost: null };
}

addEventListener("pointermove", ev => {
  if (!drag) return;
  const c = cardNow(battle.hand[drag.index]);
  if (!drag.ghost) {
    if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < DRAG_START) return;
    if (!canPlay(c)) { drag = null; return; }
    battle.selected = -1;
    drag.src.classList.remove("selected");
    drag.src.classList.add("dragging");
    drag.ghost = drag.src.cloneNode(true);
    drag.ghost.className = drag.src.className.replace("dragging", "") + " drag-ghost";
    $("stage").appendChild(drag.ghost);
    $("screen-battle").classList.toggle("targeting", needsTarget(c));
  }
  const p = stagePoint(ev);
  drag.ghost.style.left = (p.x - 70) + "px";
  drag.ghost.style.top = (p.y - 100) + "px";
  clearDropTarget();
  const i = enemyAt(ev);
  if (i >= 0 && needsTarget(c)) battle.enemies[i].el.classList.add("drop-target");
});

addEventListener("pointerup", ev => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (!d.ghost) return clickCard(d.index);  // 動かさずに離した＝クリック
  d.ghost.remove();
  clearDropTarget();
  if (battle.busy) return render();
  const c = cardNow(battle.hand[d.index]);
  const i = enemyAt(ev);
  const inPlay = stagePoint(ev).y < PLAY_LINE;
  const targets = targetable();
  if (needsTarget(c)) {
    if (i >= 0) return playCard(d.index, i);
    // 敵が1体だけなら、敵の上でなくても場に出せば当たる
    if (inPlay && targets.length === 1) return playCard(d.index, battle.enemies.indexOf(targets[0]));
  } else if (inPlay || i >= 0) {
    return playCard(d.index, battle.enemies.indexOf(targets[0]));
  }
  render();  // 使わなかったので手札へ戻す
});

// 敵の攻撃力ダウンとプレイヤーの防御ダウンを掛けたあとの攻撃力
function atkOf(e, m) {
  let atk = m.atk + e.str;  // 筋力
  if (e.weak > 0) atk = Math.floor(atk * WEAK_RATE);
  if (battle.pVuln > 0) atk = Math.floor(atk * VULN_RATE);
  return atk;
}

function intentText(e, m) {
  if (m.charge) return "💢 力をためている";
  if (m.allyStr) return `💪 味方に筋力+${m.allyStr}`;
  if (m.allyBlock) return `🛡 味方に守り${m.allyBlock}`;
  const parts = [];
  if (m.atk) parts.push(`⚔ ${atkOf(e, m)}${e.weak > 0 ? "▼" : ""}${battle.pVuln > 0 ? "▲" : ""}`);
  if (m.atk && e.def.attackCard) parts.push("🃏 +1");
  if (m.block) parts.push(`🛡 ${m.block}`);
  if (m.pWeak) parts.push(`攻撃力ダウン${m.pWeak}`);
  if (m.pVuln) parts.push(`防御ダウン${m.pVuln}`);
  return parts.join("  ");
}

// 敵にマウスを乗せたときの説明: 予告（次の行動）の意味・特徴・付いている状態
function enemyTip(e) {
  const m = moveOf(e), row = (title, text) => `<div class="tip-row"><b>${title}</b>${text}</div>`;
  const rows = [];
  if (m.charge) rows.push(row("💢 力をためている", "このターンは何もしない。次のターンに大きな攻撃が来る"));
  if (m.allyStr) rows.push(row(`💪 味方に筋力+${m.allyStr}`, `殴ってくる味方の、次の攻撃が${m.allyStr}強くなる`));
  if (m.allyBlock) rows.push(row(`🛡 味方に守り${m.allyBlock}`, `自分以外の味方がブロックを${m.allyBlock}得る`));
  if (m.atk) {
    const notes = [e.str > 0 && `筋力で+${e.str}`, e.weak > 0 && "▼ 攻撃力ダウンで0.75倍", battle.pVuln > 0 && "▲ あなたの防御ダウンで1.5倍"].filter(Boolean);
    rows.push(row(`⚔ ${atkOf(e, m)}`, `あなたのターンが終わると、${atkOf(e, m)}ダメージの攻撃をしてくる。ブロックで防げる${notes.length ? `（${notes.join("、")}）` : ""}`));
    if (e.def.attackCard) rows.push(row("🃏 +1", "攻撃と同時に、使えない「司祭長」カードを山札に1枚入れてくる"));
  }
  if (m.block) rows.push(row(`🛡 ${m.block}`, `ブロックを${m.block}得る。次に自分が動くまで残る`));
  if (m.pWeak) rows.push(row(`攻撃力ダウン${m.pWeak}`, `あなたに付ける。アタックのダメージが0.75倍になる（${m.pWeak}ターン）`));
  if (m.pVuln) rows.push(row(`防御ダウン${m.pVuln}`, `あなたに付ける。受けるダメージが1.5倍になる（${m.pVuln}ターン）`));
  if (e.def.note) rows.push(row(`特徴: ${e.def.trait}`, e.def.note));
  const notes = [];
  if (e.str > 0) notes.push(`筋力 +${e.str}: 攻撃が${e.str}強くなっている`);
  if (e.weak > 0) notes.push(`攻撃力ダウン ${e.weak}: 与えるダメージが0.75倍。動くたびに1減る`);
  if (e.vuln > 0) notes.push(`防御ダウン ${e.vuln}: 受けるダメージが1.5倍。動くたびに1減る`);
  return `<div class="tip-note tip-head">次の行動</div>` + rows.join("") + notes.map(t => `<div class="tip-note">${t}</div>`).join("");
}

// 状態の表示。1つずつ区切って、長いときは項目の間で折り返す
const statusHtml = list => list.map(t => `<span>${t}</span>`).join("");

function setBar(unitEl, hp, maxHp, block) {
  unitEl.querySelector(".fill").style.width = (hp / maxHp * 100) + "%";
  unitEl.querySelector(".label").textContent = `${hp}/${maxHp}`;
  unitEl.querySelector(".block").textContent = block > 0 ? block : "";
}

function render() {
  hideTip();
  setBar($("player"), run.hp, run.maxHp, battle.block);
  const status = [];
  const counter = battle.thorns + (battle.outfit === "nepiki" ? NEPIKI_COUNTER : 0);
  if (counter) status.push(`反撃 ${counter}`);
  if (battle.blockNext) status.push(`次のターン ブロック${battle.blockNext}`);
  if (battle.vivi.length) status.push(`ヴィヴィ ${battle.vivi.join("+")}`);
  if (battle.pWeak) status.push(`攻撃力ダウン ${battle.pWeak}`);
  if (battle.pVuln) status.push(`防御ダウン ${battle.pVuln}`);
  $("player-status").innerHTML = statusHtml(status);
  battle.enemies.forEach(e => {
    e.el.classList.toggle("dead", e.hp <= 0);
    setBar(e.el, e.hp, e.maxHp, e.block);
    e.el.querySelector(".intent").textContent = intentText(e, moveOf(e));
    e.el.querySelector(".status").innerHTML =
      statusHtml([e.def.trait, e.str > 0 && `筋力 +${e.str}`, e.weak > 0 && `攻撃力ダウン ${e.weak}`, e.vuln > 0 && `防御ダウン ${e.vuln}`].filter(Boolean));
  });
  $("screen-battle").classList.toggle("targeting", battle.selected >= 0);
  $("energy").textContent = `${battle.energy}/${ENERGY}`;
  $("pile-draw").textContent = `山札 ${battle.draw.length}`;
  $("pile-discard").textContent = `捨て札 ${battle.discard.length}`;
  $("btn-end").disabled = battle.busy;

  const hand = $("hand");
  hand.innerHTML = "";
  // 手札が多いときはカードどうしを重ねて枠に収める（gap は負にできないので、左の余白を負にする）
  const n = battle.hand.length;
  const space = n > 1 ? Math.min(8, (HAND_WIDTH - CARD_WIDTH * n) / (n - 1)) : 0;
  hand.style.gap = "0px";
  battle.hand.forEach((id, i) => {
    const el = cardEl(id, true);
    if (!canPlay(cardNow(id)) || battle.busy) el.classList.add("unplayable");
    if (i === battle.selected) el.classList.add("selected");
    el.onpointerdown = ev => onCardDown(ev, i);
    if (i > 0) el.style.marginLeft = `${space}px`;
    hand.appendChild(el);
  });
}

const HAND_WIDTH = 880;  // 手札の枠の幅（style.css の #hand）
const CARD_WIDTH = 140;  // カードの幅（style.css の .card）

// ================= メニュー・設定・図鑑 =================

function openOverlay(id) {
  if (id === "settings") syncSettingsUI();
  if (id === "dex") renderDex(false);
  hideTip();
  $(id).classList.add("show");
}

function syncSettingsUI() {
  $("vol-bgm").value = settings.bgm;
  $("vol-se").value = settings.se;
  $("mute").checked = settings.mute;
  $("vol-bgm-text").textContent = settings.bgm;
  $("vol-se-text").textContent = settings.se;
}

// カード図鑑: 全カードを「通常」か「強化」で並べる
function renderDex(up) {
  $("dex-normal").classList.toggle("on", !up);
  $("dex-up").classList.toggle("on", up);
  // 状態異常のカードは図鑑に出さない
  cardGrid($("dex-cards"), Object.keys(CARDS).filter(k => CARDS[k].type !== "status").map(k => (up ? k + "+" : k)));
}

// ================= セーブ =================
// マップに戻るたびに挑戦（run）をまるごとブラウザに保存する。戦闘の途中は保存しない
// （再開すると、その戦闘の前のマップから）。カードや遺物を消したり、階の数を変えたりして合わなくなった保存は読まない

const SAVE_KEY = "trickcal_spire_save";
const SAVE_VERSION = 2;  // 2: 全15階・宝箱（8階までの古い保存は読まない）

function saveRun() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(run)); } catch (e) { /* 保存できない環境 */ }
}

function loadRun() {
  try {
    const r = JSON.parse(localStorage.getItem(SAVE_KEY));
    const ok = r && r.version === SAVE_VERSION && Array.isArray(r.deck) && Array.isArray(r.map) && r.map.length === FLOORS + 1
      && r.deck.every(k => CARDS[k.replace("+", "")]) && (r.relics || []).every(k => RELICS[k]);
    return ok ? r : null;
  } catch (e) {
    return null;
  }
}

function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 保存できない環境 */ }
}

// タイトル: 続きがあるときだけ「つづきから」を出す
function updateTitle() {
  const saved = loadRun();
  $("btn-continue").style.display = saved ? "" : "none";
  if (saved) $("btn-continue").textContent = `つづきから（${floorName(saved.floor)}・HP ${saved.hp}/${saved.maxHp}）`;
  $("btn-start").dataset.confirm = "";
  $("btn-start").textContent = "はじめる";
}

// ================= 報酬・結果 =================

// 勝利の画面。手に入れたゴールド（エリートなら遺物も）を見せて、カードを3枚から1枚選ぶ
function showReward(gold, relic, healed = 0) {
  $("reward-gold").textContent = `💰 ${gold} ゴールドを手に入れた（所持 ${run.gold}）`
    + (healed > 0 ? `　ばんそうこうでHPが${healed}回復（${run.hp}/${run.maxHp}）` : "");
  const r = relic && RELICS[relic];
  $("reward-relic").innerHTML = r ? `<img src="${r.img}" alt=""><div><b>遺物「${r.name}」を手に入れた</b><br>${r.desc}</div>` : "";
  const box = $("reward-cards");
  box.innerHTML = "";
  shuffle([...REWARD_POOL]).slice(0, 3).forEach(id => {
    const el = cardEl(id);
    el.onclick = () => { run.deck.push(id); nextFloor(); };
    box.appendChild(el);
  });
  show("reward");
}

// 結果画面。どこまで進んだか・何をしたかと、最後のデッキを出す
function showResult(win) {
  $("result-title").textContent = win ? "クリア！" : "ゲームオーバー";
  $("screen-result").classList.toggle("win", win);
  const names = [...new Set(battle.enemies.map(e => e.def.name))].join("・");
  $("result-sub").textContent = win ? `${names}を倒した！` : `${run.floor < FLOORS ? floorName(run.floor) : "ボス戦"}で ${names} にやられた`;
  const st = run.stats;
  const rows = [
    ["到達した階", run.floor < FLOORS ? `${run.floor + 1} / ${FLOORS}階` : `ボス（${FLOORS}階のあと）`],
    ["勝った戦闘", `${st.battles}回`],
    ["倒した敵", `${st.kills}体`],
    ["集めたゴールド", `${st.goldEarned}（残り ${run.gold}）`],
    ["残りHP", `${run.hp} / ${run.maxHp}`],
    ["強化したカード", `${run.deck.filter(k => k.endsWith("+")).length}枚`],
  ];
  $("result-stats").innerHTML = rows.map(([k, v]) => `<div class="k">${k}</div><div class="v">${v}</div>`).join("");
  $("result-deck-title").textContent = `最後のデッキ　${run.deck.length}枚`;
  cardGrid($("result-deck"), run.deck);
  if (!win) playDeathVoice();
  clearSave();  // 終わった挑戦は「つづきから」に出さない
  show("result");
}

// ================= ボタン =================

// 続きがあるときの「はじめる」は、もう一度押して確かめてから続きを消す
$("btn-start").onclick = () => {
  const btn = $("btn-start");
  if (loadRun() && !btn.dataset.confirm) {
    btn.dataset.confirm = "1";
    btn.textContent = "もう一度押すと、続きを消してはじめから";
    return;
  }
  newRun();
  showMap();
};
$("btn-continue").onclick = () => {
  const saved = loadRun();
  if (!saved) return updateTitle();
  run = saved;
  showMap();
};
$("btn-end").onclick = endTurn;
// 右クリックで狙いの選択を取り消す
$("screen-battle").addEventListener("contextmenu", e => { e.preventDefault(); cancelTarget(); });
$("btn-skip").onclick = nextFloor;
$("btn-rest").onclick = nextFloor;
$("btn-heal").onclick = restHeal;
$("btn-upgrade").onclick = restUpgradeList;
$("btn-upgrade-back").onclick = showRest;
$("btn-retry").onclick = () => show("title");
$("btn-credits").onclick = () => show("credits");
$("btn-credits-back").onclick = () => show("title");
$("btn-deck").onclick = () => showPile("デッキ", run.deck);
$("pile-draw").onclick = () => showPile("山札", battle.draw);
$("pile-discard").onclick = () => showPile("捨て札", battle.discard);
// 重ねて出す画面（.overlay）: data-open で開く、data-close か背景のクリックで閉じる
document.querySelectorAll("[data-open]").forEach(b => { b.onclick = () => openOverlay(b.dataset.open); });
document.querySelectorAll(".overlay").forEach(ov => {
  ov.addEventListener("click", e => { if (e.target === ov) ov.classList.remove("show"); });
  ov.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => ov.classList.remove("show"); });
});
$("btn-menu").onclick = () => {
  $("btn-quit").dataset.confirm = "";
  $("btn-quit").textContent = "タイトルに戻る";
  openOverlay("menu");
};
$("btn-quit").onclick = () => {
  const btn = $("btn-quit");
  if (!btn.dataset.confirm) {
    btn.dataset.confirm = "1";
    btn.textContent = "もう一度押すとタイトルへ（最後のマップから再開できる）";
    return;
  }
  if (battle) battle.aborted = true;
  document.querySelectorAll(".overlay.show").forEach(ov => ov.classList.remove("show"));
  show("title");
};
$("vol-bgm").oninput = e => { settings.bgm = Number(e.target.value); applyVolume(); saveSettings(); syncSettingsUI(); };
$("vol-se").oninput = e => { settings.se = Number(e.target.value); saveSettings(); syncSettingsUI(); };
$("mute").onchange = e => { settings.mute = e.target.checked; applyVolume(); saveSettings(); };
$("dex-normal").onclick = () => renderDex(false);
$("dex-up").onclick = () => renderDex(true);
$("btn-remove").onclick = () => renderShop("remove");
$("btn-remove-back").onclick = () => renderShop("buy");
$("btn-shop-leave").onclick = nextFloor;
$("btn-chest").onclick = nextFloor;
show("boot");
// 最初の曲の展開が終わるまでは「読み込み中…」のまま。終わったらクリックで始められる
loadBgm("title").catch(() => {}).then(() => {
  $("boot-text").textContent = "クリックして開始";
  $("screen-boot").classList.add("ready");
  $("screen-boot").onclick = () => show("title");
  // 残りの曲は裏で順に読む。間に合わなかったら、読み終わったところで鳴り始める
  loadBgm("run").then(() => loadBgm("boss")).catch(() => {});
});
