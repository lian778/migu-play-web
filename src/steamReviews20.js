// Steam “不推荐”简中评测人工归纳，票数为采集时的“有用”票。更新方法见 docs/steam-reviews-v20.md。
const asOf = '2026-12-25'
const data = {
  "steam2358720": {
    "appId": 2358720,
    "summary": "大圣都取完经了，玩家还在等第六章补作业。",
    "items": [
      {
        "id": "218601858",
        "votes": 110,
        "date": "2026-02-18",
        "note": "比起新作《钟馗》，更想看到第六章做得完整些。",
        "url": "https://steamcommunity.com/profiles/76561198976288998/recommended/2358720/?l=schinese"
      },
      {
        "id": "231242787",
        "votes": 88,
        "date": "2026-07-25",
        "note": "美术和配乐很惊艳，越往后打却越有赶工感。",
        "url": "https://steamcommunity.com/profiles/76561199166267651/recommended/2358720/?l=schinese"
      },
      {
        "id": "231882545",
        "votes": 88,
        "date": "2026-08-02",
        "note": "重玩时又碰到老问题，最盼的优化一直没等到。",
        "url": "https://steamcommunity.com/profiles/76561199205797661/recommended/2358720/?l=schinese"
      }
    ]
  },
  "cs2": {
    "appId": 730,
    "summary": "换弹倒是越来越讲究了，有人更想让那颗子弹先算准。",
    "items": [
      {
        "id": "221016282",
        "votes": 559,
        "date": "2026-03-19",
        "note": "掏刀还会穿模，偏在别的细节上追求拟真，挺出戏。",
        "url": "https://steamcommunity.com/profiles/76561199157969859/recommended/730/?l=schinese"
      },
      {
        "id": "221027191",
        "votes": 317,
        "date": "2026-03-19",
        "note": "比起新增弹匣管理的负担，更希望先改善 Subtick 判定和流畅度。",
        "url": "https://steamcommunity.com/profiles/76561199723985407/recommended/730/?l=schinese"
      },
      {
        "id": "231489420",
        "votes": 272,
        "date": "2026-07-28",
        "note": "下班想打两小时放松，关游戏时反而气得脸红。",
        "url": "https://steamcommunity.com/profiles/76561199872271770/recommended/730/?l=schinese"
      }
    ]
  },
  "steam1426210": {
    "appId": 1426210,
    "summary": "说好考验两个人的默契，小象那关先考验了两个人的良心。",
    "items": [
      {
        "id": "228875866",
        "votes": 114,
        "date": "2026-06-26",
        "note": "小象那一段让人对两位主角彻底失去好感。",
        "url": "https://steamcommunity.com/profiles/76561198406043220/recommended/1426210/?l=schinese"
      },
      {
        "id": "216081944",
        "votes": 75,
        "date": "2026-01-16",
        "note": "更难受的是主角事后若无其事的态度。",
        "url": "https://steamcommunity.com/profiles/76561199780508962/recommended/1426210/?l=schinese"
      },
      {
        "id": "218356931",
        "votes": 64,
        "date": "2026-02-15",
        "note": "美术、音效和合作体验都喜欢，偏偏过不去这段剧情。",
        "url": "https://steamcommunity.com/profiles/76561198786098172/recommended/1426210/?l=schinese"
      }
    ]
  },
  "pubg": {
    "appId": 578080,
    "summary": "有人连大厅都进不去，进去了又得猜对面是枪神还是开挂。",
    "items": [
      {
        "id": "234090814",
        "votes": 403,
        "date": "2026-08-31",
        "note": "多次怀疑遭遇作弊，已经影响继续玩的意愿。",
        "url": "https://steamcommunity.com/profiles/76561198434153128/recommended/578080/?l=schinese"
      },
      {
        "id": "234919651",
        "votes": 297,
        "date": "2026-09-10",
        "note": "更新后频繁黑屏，卡在大厅，试过多种办法也没用。",
        "url": "https://steamcommunity.com/profiles/76561199091357511/recommended/578080/?l=schinese"
      },
      {
        "id": "221166701",
        "votes": 238,
        "date": "2026-03-20",
        "note": "连街机模式里对手的命中率都让人起疑。",
        "url": "https://steamcommunity.com/profiles/76561199198476175/recommended/578080/?l=schinese"
      }
    ]
  },
  "steam1091500": {
    "appId": 1091500,
    "summary": "夜之城的霓虹很满，有人第四次开档，心里还是空的。",
    "items": [
      {
        "id": "227637453",
        "votes": 410,
        "date": "2026-06-10",
        "note": "觉得成品没能兑现宣传片里那个更丰富的世界。",
        "url": "https://steamcommunity.com/profiles/76561198328398359/recommended/1091500/?l=schinese"
      },
      {
        "id": "244039052",
        "votes": 188,
        "date": "2026-12-18",
        "note": "四次尝试都没打到结局，始终感到空虚。",
        "url": "https://steamcommunity.com/profiles/76561198842191631/recommended/1091500/?l=schinese"
      },
      {
        "id": "231659675",
        "votes": 126,
        "date": "2026-07-30",
        "note": "喜欢故事，但固定第一人称反而放大了自己和 V 的情感落差。",
        "url": "https://steamcommunity.com/profiles/76561198798315696/recommended/1091500/?l=schinese"
      }
    ]
  },
  "dota": {
    "appId": 570,
    "summary": "有人打了七千小时，终于把自己也列进了背锅名单。",
    "items": [
      {
        "id": "232492637",
        "votes": 326,
        "date": "2026-08-10",
        "note": "玩了七千小时，回头才承认自己也得为败局担责。",
        "url": "https://steamcommunity.com/profiles/76561198132523573/recommended/570/?l=schinese"
      },
      {
        "id": "231457274",
        "votes": 149,
        "date": "2026-07-28",
        "note": "光看攻略就已经劝退，想靠自己摸索入门很累。",
        "url": "https://steamcommunity.com/profiles/76561199466331795/recommended/570/?l=schinese"
      },
      {
        "id": "229267275",
        "votes": 120,
        "date": "2026-07-01",
        "note": "新人匹配到一圈老手，没学到多少就先挨了骂。",
        "url": "https://steamcommunity.com/profiles/76561199217278672/recommended/570/?l=schinese"
      }
    ]
  },
  "apex": {
    "appId": 1172470,
    "summary": "赛博朋克联动真能刺激消费。有人打了两把，决定去隔壁充值。",
    "items": [
      {
        "id": "231173059",
        "votes": 334,
        "date": "2026-07-24",
        "note": "两局联动模式过后，反倒想把预算花在另一款游戏上。",
        "url": "https://steamcommunity.com/profiles/76561198149490866/recommended/1172470/?l=schinese"
      },
      {
        "id": "230974025",
        "votes": 322,
        "date": "2026-07-21",
        "note": "对露西联动皮肤的造型失望，觉得没抓住原作神韵。",
        "url": "https://steamcommunity.com/profiles/76561199221875876/recommended/1172470/?l=schinese"
      },
      {
        "id": "219880280",
        "votes": 195,
        "date": "2026-03-05",
        "note": "相比上新，玩家更在意服务器波动、声音异常和疑似作弊。",
        "url": "https://steamcommunity.com/profiles/76561198882196351/recommended/1172470/?l=schinese"
      }
    ]
  },
  "naraka": {
    "appId": 1203220,
    "summary": "比振刀更难的，是把 Steam 上的家当搬去官服。",
    "items": [
      {
        "id": "228864948",
        "votes": 246,
        "date": "2026-06-26",
        "note": "看到其他平台的转服消息，也希望 Steam 账号能转去官服。",
        "url": "https://steamcommunity.com/profiles/76561199533252005/recommended/1203220/?l=schinese"
      },
      {
        "id": "236300186",
        "votes": 189,
        "date": "2026-09-27",
        "note": "对付费内容购买后的调整不满，觉得和下单时的预期有出入。",
        "url": "https://steamcommunity.com/profiles/76561199055942658/recommended/1203220/?l=schinese"
      },
      {
        "id": "215091272",
        "votes": 120,
        "date": "2026-01-04",
        "note": "担心开发重心偏向手游，希望端游得到更多关注。",
        "url": "https://steamcommunity.com/profiles/76561199475763373/recommended/1203220/?l=schinese"
      }
    ]
  },
  "delta": {
    "appId": 2507950,
    "summary": "想安静摸个金，结果满场劝架的只有自己的钱包。",
    "items": [
      {
        "id": "229257951",
        "votes": 1580,
        "date": "2026-07-01",
        "note": "偏爱潜行搜物资，感觉最近的匹配和掉落更鼓励正面交火。",
        "url": "https://steamcommunity.com/profiles/76561199012366620/recommended/2507950/?l=schinese"
      },
      {
        "id": "220539303",
        "votes": 1362,
        "date": "2026-03-13",
        "note": "觉得物资收益追不上物价，游戏流畅度也有待提升。",
        "url": "https://steamcommunity.com/profiles/76561198447558039/recommended/2507950/?l=schinese"
      },
      {
        "id": "235243637",
        "votes": 1319,
        "date": "2026-09-14",
        "note": "几轮下来感觉太耗时间和精力，心情也受影响。",
        "url": "https://steamcommunity.com/profiles/76561198149928645/recommended/2507950/?l=schinese"
      }
    ]
  },
  "steam1245620": {
    "appId": 1245620,
    "summary": "地图让人舍不得走，剧情让人不知道往哪走。",
    "items": [
      {
        "id": "220186014",
        "votes": 153,
        "date": "2026-03-08",
        "note": "探索时处处有惊喜，碎片化叙事却让初玩者摸不清目标。",
        "url": "https://steamcommunity.com/profiles/76561199773467464/recommended/1245620/?l=schinese"
      },
      {
        "id": "229587672",
        "votes": 80,
        "date": "2026-07-04",
        "note": "接了任务也不清楚角色动机，连打头目的理由都得自己查。",
        "url": "https://steamcommunity.com/profiles/76561199823943027/recommended/1245620/?l=schinese"
      },
      {
        "id": "226695014",
        "votes": 77,
        "date": "2026-05-29",
        "note": "认可玩法，却在启动时被反作弊程序拦住。",
        "url": "https://steamcommunity.com/profiles/76561198284275272/recommended/1245620/?l=schinese"
      }
    ]
  },
  "steam1174180": {
    "appId": 1174180,
    "summary": "回到 1899 年之前，得先跟现代登录器决斗。",
    "items": [
      {
        "id": "239192180",
        "votes": 333,
        "date": "2026-11-02",
        "note": "验证码和网络报错反复出现，消磨了游玩兴致。",
        "url": "https://steamcommunity.com/profiles/76561199803842531/recommended/1174180/?l=schinese"
      },
      {
        "id": "233400914",
        "votes": 196,
        "date": "2026-08-22",
        "note": "很喜欢西部世界里的交互细节，但有时登录好几遍还是进不去。",
        "url": "https://steamcommunity.com/profiles/76561199071188678/recommended/1174180/?l=schinese"
      }
    ]
  },
  "steam292030": {
    "appId": 292030,
    "summary": "杰洛特还没接到委托，玩家先接到了崩溃报告。",
    "items": [
      {
        "id": "236460611",
        "votes": 226,
        "date": "2026-09-29",
        "note": "启动就弹出报错，得自己去找解决办法。",
        "url": "https://steamcommunity.com/profiles/76561198359457629/recommended/292030/?l=schinese"
      },
      {
        "id": "236466315",
        "votes": 132,
        "date": "2026-09-29",
        "note": "换到新版本后又碰到开局无响应，这位玩家用的是 AMD 显卡。",
        "url": "https://steamcommunity.com/profiles/76561198175056623/recommended/292030/?l=schinese"
      },
      {
        "id": "238986969",
        "votes": 53,
        "date": "2026-10-31",
        "note": "更新后始终没能顺利进入游戏。",
        "url": "https://steamcommunity.com/profiles/76561199275822856/recommended/292030/?l=schinese"
      }
    ]
  },
  "steam1086940": {
    "appId": 1086940,
    "summary": "骰子可以重扔，第三章的坏档可没这么好救。",
    "items": [
      {
        "id": "217220205",
        "votes": 14,
        "date": "2026-01-31",
        "note": "喜欢游戏本身，但存档问题一直没解决，只能尝试回退版本。",
        "url": "https://steamcommunity.com/profiles/76561198367360049/recommended/1086940/?l=schinese"
      },
      {
        "id": "215233606",
        "votes": 14,
        "date": "2026-01-05",
        "note": "进入下城区地下区域后存档异常，传送离开还会闪退。",
        "url": "https://steamcommunity.com/profiles/76561198990251475/recommended/1086940/?l=schinese"
      },
      {
        "id": "221258720",
        "votes": 12,
        "date": "2026-03-21",
        "note": "对初次接触这类游戏的人来说，开场给的信息太多。",
        "url": "https://steamcommunity.com/profiles/76561198402149677/recommended/1086940/?l=schinese"
      }
    ]
  },
  "steam2246340": {
    "appId": 2246340,
    "summary": "猎人想要帧数，也想看清怪物身上那层毛。",
    "items": [
      {
        "id": "227290816",
        "votes": 2294,
        "date": "2026-06-06",
        "note": "流畅度没过关，剧情平淡，可玩的内容也不够多。",
        "url": "https://steamcommunity.com/profiles/76561198106386733/recommended/2246340/?l=schinese"
      },
      {
        "id": "217037186",
        "votes": 370,
        "date": "2026-01-29",
        "note": "装了高清材质包，更新后还是觉得地面和怪物细节变糊了。",
        "url": "https://steamcommunity.com/profiles/76561199239509200/recommended/2246340/?l=schinese"
      },
      {
        "id": "215483367",
        "votes": 297,
        "date": "2026-01-08",
        "note": "喜欢地图的层次，但感觉换成实际狩猎就没用上这些设计。",
        "url": "https://steamcommunity.com/profiles/76561198096466076/recommended/2246340/?l=schinese"
      }
    ]
  },
  "steam1030300": {
    "appId": 1030300,
    "summary": "输给头目可以再练，输完还得跑半张图就有点磨人了。",
    "items": [
      {
        "id": "214814169",
        "votes": 297,
        "date": "2026-01-01",
        "note": "主机版已经全成就，仍觉得这次门槛高，不建议盲目跟风。",
        "url": "https://steamcommunity.com/profiles/76561198361717896/recommended/1030300/?l=schinese"
      },
      {
        "id": "240165828",
        "votes": 213,
        "date": "2026-11-14",
        "note": "喜欢战斗的挑战性，耗尽耐心的却是重试前的长距离跑图。",
        "url": "https://steamcommunity.com/profiles/76561199869617843/recommended/1030300/?l=schinese"
      }
    ]
  },
  "steam1551360": {
    "appId": 1551360,
    "summary": "下雨了，玩家在找抓地力，电脑对手在弯道里找油门。",
    "items": [
      {
        "id": "226703745",
        "votes": 187,
        "date": "2026-05-29",
        "note": "感觉电脑对手高速过弯也很稳，雨天尤其显得不公平。",
        "url": "https://steamcommunity.com/profiles/76561198812699483/recommended/1551360/?l=schinese"
      },
      {
        "id": "216736665",
        "votes": 63,
        "date": "2026-01-25",
        "note": "喜欢风景和车身质感，长时间玩下来却觉得有些单调。",
        "url": "https://steamcommunity.com/profiles/76561198381705211/recommended/1551360/?l=schinese"
      }
    ]
  },
  "steam2357570": {
    "appId": 2357570,
    "summary": "还没选到英雄，扫码和手机验证就先把人拦在门外。",
    "items": [
      {
        "id": "229501621",
        "votes": 495,
        "date": "2026-07-03",
        "note": "原以为能直接关联战网账号，实际扫码和地区选择很费劲。",
        "url": "https://steamcommunity.com/profiles/76561198871758072/recommended/2357570/?l=schinese"
      },
      {
        "id": "236525401",
        "votes": 219,
        "date": "2026-09-30",
        "note": "在注册时卡在人机验证和手机绑定环节。",
        "url": "https://steamcommunity.com/profiles/76561199031079414/recommended/2357570/?l=schinese"
      }
    ]
  },
  "steam2767030": {
    "appId": 2767030,
    "summary": "单排党想要公平对局，漫威迷只想和朋友一起打打反派。",
    "items": [
      {
        "id": "228368546",
        "votes": 128,
        "date": "2026-06-20",
        "note": "认可画面和角色还原度，却觉得单排的竞技平衡不够好。",
        "url": "https://steamcommunity.com/profiles/76561198804243203/recommended/2767030/?l=schinese"
      },
      {
        "id": "240201409",
        "votes": 75,
        "date": "2026-11-15",
        "note": "希望能有常驻合作打怪模式，再多些漫画和电影联动。",
        "url": "https://steamcommunity.com/profiles/76561198061730953/recommended/2767030/?l=schinese"
      }
    ]
  },
  "steam359550": {
    "appId": 359550,
    "summary": "墙能炸开，启动器这扇门有时还真打不开。",
    "items": [
      {
        "id": "232515070",
        "votes": 83,
        "date": "2026-08-11",
        "note": "反作弊程序卡在启动环节，还遇到服务器问题。",
        "url": "https://steamcommunity.com/profiles/76561199185656933/recommended/359550/?l=schinese"
      },
      {
        "id": "227070630",
        "votes": 53,
        "date": "2026-06-03",
        "note": "更新之后游戏无法启动。",
        "url": "https://steamcommunity.com/profiles/76561198868249181/recommended/359550/?l=schinese"
      }
    ]
  },
  "steam2001120": {
    "appId": 2001120,
    "summary": "从《双人成行》过来的玩家，最想念的是能随手摸两下的路边小机关。",
    "items": [
      {
        "id": "189671309",
        "votes": 76,
        "date": "2025-03-08",
        "note": "自由探索的空间变少，各个世界的固定能力也限制了玩法。",
        "url": "https://steamcommunity.com/profiles/76561198138505200/recommended/2001120/?l=schinese"
      },
      {
        "id": "189600659",
        "votes": 48,
        "date": "2025-03-07",
        "note": "环境和武器互动偏少，重复关卡冲淡了新鲜感。",
        "url": "https://steamcommunity.com/profiles/76561199013193232/recommended/2001120/?l=schinese"
      }
    ]
  },
  "steam1938090": {
    "appId": 1938090,
    "summary": "想打把战区，更新、重启、再更新，已经跑完一轮铁人三项。",
    "items": [
      {
        "id": "238322414",
        "votes": 822,
        "date": "2026-10-23",
        "note": "感觉击倒对手要打很久，自己倒下却快得多。",
        "url": "https://steamcommunity.com/profiles/76561199473611597/recommended/1938090/?l=schinese"
      },
      {
        "id": "238805405",
        "votes": 186,
        "date": "2026-10-29",
        "note": "玩了约六十小时 DMZ，觉得带装备进场的风险和收益不匹配。",
        "url": "https://steamcommunity.com/profiles/76561199595062620/recommended/1938090/?l=schinese"
      },
      {
        "id": "218069226",
        "votes": 139,
        "date": "2026-02-11",
        "note": "列了一长串进战区前要走的步骤，切换客户端还得再等更新。",
        "url": "https://steamcommunity.com/profiles/76561198301273964/recommended/1938090/?l=schinese"
      }
    ]
  },
  "steam3240220": {
    "appId": 3240220,
    "summary": "进洛圣都要过登录器，进了公开战局还得防人捣乱。",
    "items": [
      {
        "id": "241857988",
        "votes": 257,
        "date": "2026-11-26",
        "note": "希望把账号登录整合进游戏，省掉单独启动平台的麻烦。",
        "url": "https://steamcommunity.com/profiles/76561199010453816/recommended/3240220/?l=schinese"
      },
      {
        "id": "221161808",
        "votes": 219,
        "date": "2026-03-20",
        "note": "公开战局里碰到疑似作弊骚扰，赚钱速度也跟不上物价。",
        "url": "https://steamcommunity.com/profiles/76561199086825547/recommended/3240220/?l=schinese"
      }
    ]
  },
  "steam553850": {
    "appId": 553850,
    "summary": "玩家想跟虫子开战，结果先跟开发组吵起了模组。",
    "items": [
      {
        "id": "238203363",
        "votes": 1420,
        "date": "2026-10-21",
        "note": "对团队回应社区反馈的态度失望。",
        "url": "https://steamcommunity.com/profiles/76561198224188972/recommended/553850/?l=schinese"
      },
      {
        "id": "238151809",
        "votes": 1227,
        "date": "2026-10-20",
        "note": "最开心的一段游玩时光来自社区模组，遗憾没持续多久。",
        "url": "https://steamcommunity.com/profiles/76561199218451932/recommended/553850/?l=schinese"
      },
      {
        "id": "238146599",
        "votes": 761,
        "date": "2026-10-20",
        "note": "不理解合作打怪游戏对模组的态度，更希望先处理平衡和性能问题。",
        "url": "https://steamcommunity.com/profiles/76561198875548704/recommended/553850/?l=schinese"
      }
    ]
  },
  "steam1085660": {
    "appId": 1085660,
    "summary": "守护者还记得以前一起下本的人，对现在的运营却没了耐心。",
    "items": [
      {
        "id": "226440857",
        "votes": 126,
        "date": "2026-05-26",
        "note": "很在乎这款游戏，所以格外失望于开发团队的决策。",
        "url": "https://steamcommunity.com/profiles/76561199037365286/recommended/1085660/?l=schinese"
      },
      {
        "id": "236385871",
        "votes": 73,
        "date": "2026-09-28",
        "note": "回想起来，最留恋的是当年一起玩的人。",
        "url": "https://steamcommunity.com/profiles/76561199013378783/recommended/1085660/?l=schinese"
      }
    ]
  },
  "steam230410": {
    "appId": 230410,
    "summary": "玩到一千小时还自称萌新，难怪有人觉得维基才是真正的教程。",
    "items": [
      {
        "id": "218069529",
        "votes": 149,
        "date": "2026-02-11",
        "note": "老朋友送礼后账号遭封，这位玩家对处罚和申诉结果有疑问。",
        "url": "https://steamcommunity.com/profiles/76561198931107952/recommended/230410/?l=schinese"
      },
      {
        "id": "228151617",
        "votes": 90,
        "date": "2026-06-17",
        "note": "很多系统靠自己查资料或请教老玩家才能弄明白。",
        "url": "https://steamcommunity.com/profiles/76561198066828931/recommended/230410/?l=schinese"
      }
    ]
  },
  "steam440": {
    "appId": 440,
    "summary": "有人打一千多小时才后悔，有人还在等官方多更新几次。",
    "items": [
      {
        "id": "228349505",
        "votes": 60,
        "date": "2026-06-20",
        "note": "投入上千小时后，仍对对局氛围和平衡性失望。",
        "url": "https://steamcommunity.com/profiles/76561198801295109/recommended/440/?l=schinese"
      },
      {
        "id": "231969298",
        "votes": 18,
        "date": "2026-08-03",
        "note": "觉得官方更新太少，随机暴击和匹配体验也有改善空间。",
        "url": "https://steamcommunity.com/profiles/76561199522636330/recommended/440/?l=schinese"
      }
    ]
  },
  "steam1593500": {
    "appId": 1593500,
    "summary": "奎爷能劈开一座山，却被一道开门谜题罚站。",
    "items": [
      {
        "id": "239518372",
        "votes": 57,
        "date": "2026-11-07",
        "note": "解谜频率高，沙盘开门那段因为提示不清走了许多冤枉路。",
        "url": "https://steamcommunity.com/profiles/76561199138963927/recommended/1593500/?l=schinese"
      },
      {
        "id": "229813084",
        "votes": 18,
        "date": "2026-07-07",
        "note": "画面和优化都满意，重复的敌人与谜题却打断了战斗节奏。",
        "url": "https://steamcommunity.com/profiles/76561198179476817/recommended/1593500/?l=schinese"
      }
    ]
  },
  "steam1623730": {
    "appId": 1623730,
    "summary": "帕鲁自己会瞄准，主人一骑上去反而得靠猜。",
    "items": [
      {
        "id": "239410231",
        "votes": 187,
        "date": "2026-11-05",
        "note": "抓宠和建造很上头，可骑乘时手动放技能很难判断落点。",
        "url": "https://steamcommunity.com/profiles/76561198119490880/recommended/1623730/?l=schinese"
      },
      {
        "id": "214138969",
        "votes": 147,
        "date": "2025-12-25",
        "note": "部分处理帕鲁的工具和动画让人不舒服。",
        "url": "https://steamcommunity.com/profiles/76561198041371938/recommended/1623730/?l=schinese"
      },
      {
        "id": "230099077",
        "votes": 134,
        "date": "2026-07-10",
        "note": "刚进游戏就遇到卡顿，还没来得及体验新内容。",
        "url": "https://steamcommunity.com/profiles/76561198119334493/recommended/1623730/?l=schinese"
      }
    ]
  },
  "steam582010": {
    "appId": 582010,
    "summary": "新人知道怪该抓活的，问题是捕获这堂课谁来上？",
    "items": [
      {
        "id": "227225807",
        "votes": 442,
        "date": "2026-06-05",
        "note": "第一次接触这个系列，实机画质没达到自己的预期。",
        "url": "https://steamcommunity.com/profiles/76561199638442626/recommended/582010/?l=schinese"
      },
      {
        "id": "230684826",
        "votes": 63,
        "date": "2026-07-17",
        "note": "捕获、麻痹肉等玩法说明太少，新猎人常得另查资料。",
        "url": "https://steamcommunity.com/profiles/76561199075703791/recommended/582010/?l=schinese"
      }
    ]
  },
  "steam814380": {
    "appId": 814380,
    "summary": "有人花了两小时，和赤鬼建立了单方面的深厚仇恨。",
    "items": [
      {
        "id": "238826771",
        "votes": 29,
        "date": "2026-10-29",
        "note": "前期就卡在赤鬼身上，反复挑战两小时后卸载了。",
        "url": "https://steamcommunity.com/profiles/76561198056700511/recommended/814380/?l=schinese"
      },
      {
        "id": "239096187",
        "votes": 13,
        "date": "2026-11-01",
        "note": "精英敌人身边还围着小兵，很难安心练习单挑。",
        "url": "https://steamcommunity.com/profiles/76561199353817490/recommended/814380/?l=schinese"
      }
    ]
  },
  "steam367520": {
    "appId": 367520,
    "summary": "有人把全结局都打了，还是没舍得让朋友跟着受苦。",
    "items": [
      {
        "id": "33598020",
        "votes": 401,
        "date": "2017-07-17",
        "note": "达成全结局、完成度接近满分，仍不建议只凭名气入手。",
        "url": "https://steamcommunity.com/profiles/76561198073584092/recommended/367520/?l=schinese"
      },
      {
        "id": "44046627",
        "votes": 315,
        "date": "2018-08-10",
        "note": "认可作品质量，但希望怕受挫的玩家先看看实际游玩过程。",
        "url": "https://steamcommunity.com/profiles/76561198364102540/recommended/367520/?l=schinese"
      }
    ]
  },
  "steam1145360": {
    "appId": 1145360,
    "summary": "逃出冥界的路上，有人先被老熟脸的敌人劝退了。",
    "items": [
      {
        "id": "220487168",
        "votes": 14,
        "date": "2026-03-12",
        "note": "重复遇到同一批敌人，玩久了新鲜感不足。",
        "url": "https://steamcommunity.com/profiles/76561199352230546/recommended/1145360/?l=schinese"
      },
      {
        "id": "226611417",
        "votes": 12,
        "date": "2026-05-28",
        "note": "可尝试的搭配和操作方式没有预想中丰富。",
        "url": "https://steamcommunity.com/profiles/76561198323195246/recommended/1145360/?l=schinese"
      }
    ]
  },
  "steam1145350": {
    "appId": 1145350,
    "summary": "有玩家想练近战，游戏却仿佛劝他先去打工攒资源。",
    "items": [
      {
        "id": "228859226",
        "votes": 61,
        "date": "2026-06-26",
        "note": "喜欢美术、配乐和对白，局外成长的投入却让人没了耐心。",
        "url": "https://steamcommunity.com/profiles/76561199124757819/recommended/1145350/?l=schinese"
      },
      {
        "id": "219129331",
        "votes": 59,
        "date": "2026-02-25",
        "note": "觉得局外升级太影响实战，近战和远程的体验也不够平衡。",
        "url": "https://steamcommunity.com/profiles/76561198181940583/recommended/1145350/?l=schinese"
      }
    ]
  },
  "steam601150": {
    "appId": 601150,
    "summary": "系列老粉在等新作，刚入坑的还在找汉化补丁。",
    "items": [
      {
        "id": "225334831",
        "votes": 19,
        "date": "2026-05-12",
        "note": "认可系列动作设计，却对续作进展和改编动画失望。",
        "url": "https://steamcommunity.com/profiles/76561199754257767/recommended/601150/?l=schinese"
      },
      {
        "id": "232502309",
        "votes": 15,
        "date": "2026-08-10",
        "note": "希望中文翻译能更完整，省去自己打补丁的工夫。",
        "url": "https://steamcommunity.com/profiles/76561198144462647/recommended/601150/?l=schinese"
      }
    ]
  },
  "steam1325200": {
    "appId": 1325200,
    "summary": "招式练熟了没？先别急，还有等级、装备和技能点要刷。",
    "items": [
      {
        "id": "217165036",
        "votes": 47,
        "date": "2026-01-30",
        "note": "动作系统很突出，其他环节却没有相同的水准。",
        "url": "https://steamcommunity.com/profiles/76561199191126181/recommended/1325200/?l=schinese"
      },
      {
        "id": "232323499",
        "votes": 25,
        "date": "2026-08-08",
        "note": "后期连普通遭遇都像头目战，感觉比操作更考验刷装备的时间。",
        "url": "https://steamcommunity.com/profiles/76561198353913483/recommended/1325200/?l=schinese"
      }
    ]
  },
  "steam750920": {
    "appId": 750920,
    "summary": "有人的古墓机关，最后是在画面设置里解开的。",
    "items": [
      {
        "id": "236548697",
        "votes": 57,
        "date": "2026-09-30",
        "note": "遇到转盘不动的情况，打开垂直同步之后才得以继续。",
        "url": "https://steamcommunity.com/profiles/76561198956735120/recommended/750920/?l=schinese"
      },
      {
        "id": "237530058",
        "votes": 24,
        "date": "2026-10-12",
        "note": "攀爬路线难辨认，明明找对了方向也会因判定掉下去。",
        "url": "https://steamcommunity.com/profiles/76561198383539962/recommended/750920/?l=schinese"
      }
    ]
  },
  "steam2420110": {
    "appId": 2420110,
    "summary": "地图上近在眼前的宝藏，可能得等做完好几个任务才能回来拿。",
    "items": [
      {
        "id": "242989004",
        "votes": 16,
        "date": "2026-12-04",
        "note": "开局区域就有不少要靠后期能力解开的探索点，总得折返。",
        "url": "https://steamcommunity.com/profiles/76561198310598360/recommended/2420110/?l=schinese"
      },
      {
        "id": "218474472",
        "votes": 15,
        "date": "2026-02-17",
        "note": "视听演出很亮眼，重复的开放世界探索却让人玩到三十小时就停了。",
        "url": "https://steamcommunity.com/profiles/76561199183702451/recommended/2420110/?l=schinese"
      }
    ]
  },
  "steam1850570": {
    "appId": 1850570,
    "summary": "山路可以慢慢走，最难适应的却是开车和读邮件。",
    "items": [
      {
        "id": "234696591",
        "votes": 23,
        "date": "2026-09-07",
        "note": "投影式文字效果让眼睛敏感的玩家难以长时间阅读。",
        "url": "https://steamcommunity.com/profiles/76561198318751985/recommended/1850570/?l=schinese"
      },
      {
        "id": "219270982",
        "votes": 18,
        "date": "2026-02-26",
        "note": "认可剧情和玩法，载具操控却成了旅途里最难忍的部分。",
        "url": "https://steamcommunity.com/profiles/76561199492894941/recommended/1850570/?l=schinese"
      }
    ]
  },
  "steam1448440": {
    "appId": 1448440,
    "summary": "打到后来，看见精英怪就知道高处大概还蹲着个射手。",
    "items": [
      {
        "id": "239766009",
        "votes": 15,
        "date": "2026-11-09",
        "note": "前期的三国题材很新鲜，后期反复遇到相似的敌人组合。",
        "url": "https://steamcommunity.com/profiles/76561199110596265/recommended/1448440/?l=schinese"
      },
      {
        "id": "229574658",
        "votes": 12,
        "date": "2026-07-04",
        "note": "深红和黑色的画面难辨动作，部分战斗还遇到了掉帧。",
        "url": "https://steamcommunity.com/profiles/76561199109393187/recommended/1448440/?l=schinese"
      }
    ]
  },
  "steam1627720": {
    "appId": 1627720,
    "summary": "老魂玩家带着一身肌肉记忆进来，第一课是怀疑自己的闪避。",
    "items": [
      {
        "id": "231493579",
        "votes": 46,
        "date": "2026-07-28",
        "note": "觉得诸多熟悉的战斗机制没能很好配合，通关后不想再开一轮。",
        "url": "https://steamcommunity.com/profiles/76561198095829030/recommended/1627720/?l=schinese"
      },
      {
        "id": "214926752",
        "votes": 36,
        "date": "2026-01-02",
        "note": "习惯靠闪避过关，却很难把握无敌时间和攻击判定。",
        "url": "https://steamcommunity.com/profiles/76561198324486180/recommended/1627720/?l=schinese"
      }
    ]
  },
  "steam1296830": {
    "appId": 1296830,
    "summary": "第一章有人被建议回去刷狼，最后又有人省了一路药没用上。",
    "items": [
      {
        "id": "217086003",
        "votes": 24,
        "date": "2026-01-29",
        "note": "最终战的致命处决让之前省药和堆血量的准备落空。",
        "url": "https://steamcommunity.com/profiles/76561199215680187/recommended/1296830/?l=schinese"
      },
      {
        "id": "232594075",
        "votes": 17,
        "date": "2026-08-12",
        "note": "早期卡关后去找攻略，发现建议是反复刷资源升级。",
        "url": "https://steamcommunity.com/profiles/76561198181940583/recommended/1296830/?l=schinese"
      }
    ]
  },
  "steam1366540": {
    "appId": 1366540,
    "summary": "工厂越来越自动化，拆厂重建的活儿还得自己干。",
    "items": [
      {
        "id": "86301803",
        "votes": 122,
        "date": "2021-02-10",
        "note": "举了一个星球要布置上千台熔炉的例子，扩产时重复劳动太多。",
        "url": "https://steamcommunity.com/profiles/76561198135034724/recommended/1366540/?l=schinese"
      },
      {
        "id": "85601852",
        "votes": 39,
        "date": "2021-01-30",
        "note": "每次技术升级都想推倒重建，几小时的布置一下就白费了。",
        "url": "https://steamcommunity.com/profiles/76561198409760184/recommended/1366540/?l=schinese"
      }
    ]
  },
  "steam268910": {
    "appId": 268910,
    "summary": "有人帮对象过了几关，信心满满换回自己的存档，又被打回了原形。",
    "items": [
      {
        "id": "35310231",
        "votes": 117,
        "date": "2017-09-30",
        "note": "几次想撤掉差评，重试后还是觉得难度高得吃不消。",
        "url": "https://steamcommunity.com/profiles/76561198050176351/recommended/268910/?l=schinese"
      },
      {
        "id": "35990003",
        "votes": 69,
        "date": "2017-10-25",
        "note": "有时角色倒下后手柄一直震动，得等到下一次失败才停。",
        "url": "https://steamcommunity.com/profiles/76561198143640813/recommended/268910/?l=schinese"
      }
    ]
  },
  "steam728880": {
    "appId": 728880,
    "summary": "异地恋厨房里，最慢的一道菜叫网络延迟。",
    "items": [
      {
        "id": "231179561",
        "votes": 53,
        "date": "2026-07-24",
        "note": "联机卡顿严重，希望改善服务器表现。",
        "url": "https://steamcommunity.com/profiles/76561198965301216/recommended/728880/?l=schinese"
      },
      {
        "id": "239190412",
        "votes": 23,
        "date": "2026-11-02",
        "note": "远程一起玩容易着急，更愿意两个人坐在一起开局。",
        "url": "https://steamcommunity.com/profiles/76561198731417725/recommended/728880/?l=schinese"
      }
    ]
  },
  "steam1260320": {
    "appId": 1260320,
    "summary": "派对里最疼的两拳，来自等级悬殊的匹配和转不过来的键盘。",
    "items": [
      {
        "id": "228105096",
        "votes": 775,
        "date": "2026-06-16",
        "note": "没朋友一起时容易腻，匹配到的队友等级差距也很大。",
        "url": "https://steamcommunity.com/profiles/76561199486004927/recommended/1260320/?l=schinese"
      },
      {
        "id": "235205172",
        "votes": 238,
        "date": "2026-09-14",
        "note": "觉得键盘很难像手柄那样转圈把人甩出去，影响对抗。",
        "url": "https://steamcommunity.com/profiles/76561198242336846/recommended/1260320/?l=schinese"
      }
    ]
  },
  "steam477160": {
    "appId": 477160,
    "summary": "按下空格，等角色真正起跳，手指都酸了。",
    "items": [
      {
        "id": "235476377",
        "votes": 24,
        "date": "2026-09-18",
        "note": "联机跳跃响应很慢，试了加速器也没有改善。",
        "url": "https://steamcommunity.com/profiles/76561199858355389/recommended/477160/?l=schinese"
      },
      {
        "id": "219208754",
        "votes": 19,
        "date": "2026-02-26",
        "note": "手柄操作有些累，单人偏闷，和朋友玩才有意思。",
        "url": "https://steamcommunity.com/profiles/76561198966222580/recommended/477160/?l=schinese"
      }
    ]
  },
  "steam322330": {
    "appId": 322330,
    "summary": "明明在同一个世界，房主和朋友玩出了时差。",
    "items": [
      {
        "id": "226209365",
        "votes": 178,
        "date": "2026-05-23",
        "note": "联机动作明显落后于房主，影响一起生存。",
        "url": "https://steamcommunity.com/profiles/76561199199329077/recommended/322330/?l=schinese"
      },
      {
        "id": "217857662",
        "votes": 120,
        "date": "2026-02-08",
        "note": "希望在推出新皮肤的同时，多花些力气优化服务器。",
        "url": "https://steamcommunity.com/profiles/76561199668847290/recommended/322330/?l=schinese"
      }
    ]
  },
  "steam413150": {
    "appId": 413150,
    "summary": "种田挺和气，一聊到谁能结婚，鹈鹕镇开起了辩论会。",
    "items": [
      {
        "id": "219419828",
        "votes": 125,
        "date": "2026-02-28",
        "note": "很喜欢原来的游戏，对克林特成为婚恋候选人的消息难以接受。",
        "url": "https://steamcommunity.com/profiles/76561199860481371/recommended/413150/?l=schinese"
      },
      {
        "id": "219446164",
        "votes": 34,
        "date": "2026-02-28",
        "note": "独居或不想养孩子的玩法，跟收集和成就目标有冲突。",
        "url": "https://steamcommunity.com/profiles/76561198798294161/recommended/413150/?l=schinese"
      }
    ]
  },
  "steam105600": {
    "appId": 105600,
    "summary": "最像劝买的一组差评。有人怕你挖着挖着连晚饭都忘了。",
    "items": [
      {
        "id": "231369320",
        "votes": 98,
        "date": "2026-07-26",
        "note": "用反话提醒太容易沉迷，连别的游戏都不想碰了。",
        "url": "https://steamcommunity.com/profiles/76561199864906242/recommended/105600/?l=schinese"
      },
      {
        "id": "228859814",
        "votes": 59,
        "date": "2026-06-26",
        "note": "夸张地形容玩起来忘记吃饭和睡觉。",
        "url": "https://steamcommunity.com/profiles/76561199144104757/recommended/105600/?l=schinese"
      },
      {
        "id": "232501899",
        "votes": 20,
        "date": "2026-08-10",
        "note": "打了几百小时仍然喜欢，但碰上联机问题和存档丢失。",
        "url": "https://steamcommunity.com/profiles/76561199683719183/recommended/105600/?l=schinese"
      }
    ]
  },
  "steam892970": {
    "appId": 892970,
    "summary": "维京人倒下只要一秒，独自跑回去捡装备却像又开了趟远征。",
    "items": [
      {
        "id": "234853919",
        "votes": 501,
        "date": "2026-09-10",
        "note": "后续区域反复升级武器、应对数值更高的敌人，变化不够多。",
        "url": "https://steamcommunity.com/profiles/76561198319862701/recommended/892970/?l=schinese"
      },
      {
        "id": "234881998",
        "votes": 71,
        "date": "2026-09-10",
        "note": "独自玩时即使调高掉落仍很费工夫，死亡后的长途折返尤其吃力。",
        "url": "https://steamcommunity.com/profiles/76561198976443621/recommended/892970/?l=schinese"
      }
    ]
  },
  "steam244210": {
    "appId": 244210,
    "summary": "弯道难过，全套追加内容的账单也不太好过。",
    "items": [
      {
        "id": "60756045",
        "votes": 207,
        "date": "2019-12-28",
        "note": "先买本体再考虑补全，发现单买追加内容的成本很高。",
        "url": "https://steamcommunity.com/profiles/76561198147070652/recommended/244210/?l=schinese"
      },
      {
        "id": "115941469",
        "votes": 90,
        "date": "2022-05-24",
        "note": "认可模拟体验，但对新手而言上手难度太高。",
        "url": "https://steamcommunity.com/profiles/76561198822377853/recommended/244210/?l=schinese"
      }
    ]
  },
  "steam227300": {
    "appId": 227300,
    "summary": "想安心跑趟长途，有人先被路上其他车的开法整紧张了。",
    "items": [
      {
        "id": "53762270",
        "votes": 86,
        "date": "2019-07-06",
        "note": "多年玩下来，觉得更新过于集中在涂装和地图上。",
        "url": "https://steamcommunity.com/profiles/76561198276452154/recommended/227300/?l=schinese"
      },
      {
        "id": "122069947",
        "votes": 17,
        "date": "2022-09-11",
        "note": "遭遇别的车辆超车后，对交通规则的判定是否公平产生疑问。",
        "url": "https://steamcommunity.com/profiles/76561198333719865/recommended/227300/?l=schinese"
      }
    ]
  },
  "steam1364780": {
    "appId": 1364780,
    "summary": "场内得算对手的气，场外还得算充值后会剩几块。",
    "items": [
      {
        "id": "226272200",
        "votes": 432,
        "date": "2026-05-24",
        "note": "固定充值档位很难刚好买下想要的内容。",
        "url": "https://steamcommunity.com/profiles/76561199140530360/recommended/1364780/?l=schinese"
      },
      {
        "id": "237711381",
        "votes": 330,
        "date": "2026-10-15",
        "note": "担心新角色的强度影响对局，不建议新手急着入坑。",
        "url": "https://steamcommunity.com/profiles/76561199203487189/recommended/1364780/?l=schinese"
      }
    ]
  },
  "steam1778820": {
    "appId": 1778820,
    "summary": "被打击感吸引进来的新手，可能先被一阵乱拳打懵。",
    "items": [
      {
        "id": "228459510",
        "votes": 39,
        "date": "2026-06-21",
        "note": "觉得随手连续按键也容易占便宜，对新人不够友好。",
        "url": "https://steamcommunity.com/profiles/76561198800803747/recommended/1778820/?l=schinese"
      },
      {
        "id": "220907734",
        "votes": 31,
        "date": "2026-03-18",
        "note": "对局里频繁碰到不停抢攻的打法，少了期待中的博弈。",
        "url": "https://steamcommunity.com/profiles/76561198101475315/recommended/1778820/?l=schinese"
      }
    ]
  },
  "steam289070": {
    "appId": 289070,
    "summary": "想再来一回合，先得看看更新后老模组还能不能用。",
    "items": [
      {
        "id": "238275472",
        "votes": 139,
        "date": "2026-10-22",
        "note": "买了本体后想趁折扣补齐白金版，却碰到购买限制。",
        "url": "https://steamcommunity.com/profiles/76561198760851909/recommended/289070/?l=schinese"
      },
      {
        "id": "239469968",
        "votes": 118,
        "date": "2026-11-06",
        "note": "希望单机玩家能保留熟悉的版本，自己决定何时更新。",
        "url": "https://steamcommunity.com/profiles/76561198101148190/recommended/289070/?l=schinese"
      },
      {
        "id": "240623093",
        "votes": 88,
        "date": "2026-11-20",
        "note": "更新后老模组无法正常使用。",
        "url": "https://steamcommunity.com/profiles/76561198351103989/recommended/289070/?l=schinese"
      }
    ]
  },
  "steam255710": {
    "appId": 255710,
    "summary": "市长最怕的灾害，居然是客户端更新。",
    "items": [
      {
        "id": "241637184",
        "votes": 142,
        "date": "2026-11-25",
        "note": "更新导致资产和模组失效，投入几百小时的存档也受影响。",
        "url": "https://steamcommunity.com/profiles/76561199082092637/recommended/255710/?l=schinese"
      },
      {
        "id": "234822245",
        "votes": 57,
        "date": "2026-09-09",
        "note": "觉得许多功能要靠模组补齐，本体还不够完整。",
        "url": "https://steamcommunity.com/profiles/76561198349170531/recommended/255710/?l=schinese"
      }
    ]
  },
  "steam646570": {
    "appId": 646570,
    "summary": "塔越爬越高，有人却开始问，除了挑战自己还能拿到什么？",
    "items": [
      {
        "id": "218830124",
        "votes": 14,
        "date": "2026-02-21",
        "note": "高难度的额外奖励不多，对只想轻松玩几局的人吸引力有限。",
        "url": "https://steamcommunity.com/profiles/76561198859220333/recommended/646570/?l=schinese"
      },
      {
        "id": "222709816",
        "votes": 11,
        "date": "2026-04-07",
        "note": "学习成本高，也不习惯教学里反复读档尝试的玩法。",
        "url": "https://steamcommunity.com/profiles/76561198327802618/recommended/646570/?l=schinese"
      }
    ]
  },
  "steam2379780": {
    "appId": 2379780,
    "summary": "好不容易凑出一手好牌，头目一句话，规矩全换了。",
    "items": [
      {
        "id": "159137586",
        "votes": 50,
        "date": "2024-02-24",
        "note": "整体玩得很投入，却觉得部分头目设置的限制过于苛刻。",
        "url": "https://steamcommunity.com/profiles/76561198150033302/recommended/2379780/?l=schinese"
      },
      {
        "id": "159308440",
        "votes": 42,
        "date": "2024-02-26",
        "note": "高难度开局压力太大，前期留给调整牌组的空间不够。",
        "url": "https://steamcommunity.com/profiles/76561198239290678/recommended/2379780/?l=schinese"
      }
    ]
  },
  "steam620": {
    "appId": 620,
    "summary": "双人模式的第一道谜题，有人是靠改昵称解开的。",
    "items": [
      {
        "id": "40913487",
        "votes": 133,
        "date": "2018-03-19",
        "note": "联机无响应时，这位玩家建议先检查双方的昵称。",
        "url": "https://steamcommunity.com/profiles/76561198194098617/recommended/620/?l=schinese"
      },
      {
        "id": "72937611",
        "votes": 84,
        "date": "2020-07-19",
        "note": "曾遇到黑屏或掉线，把 Steam 昵称改成英文后才连上。",
        "url": "https://steamcommunity.com/profiles/76561198848758496/recommended/620/?l=schinese"
      }
    ]
  },
  "steam548430": {
    "appId": 548430,
    "summary": "矿洞黑点无所谓，挖到一半突然回到桌面就很难受了。",
    "items": [
      {
        "id": "232590846",
        "votes": 23,
        "date": "2026-08-12",
        "note": "火山等区域越来越卡，调低分辨率也不太管用。",
        "url": "https://steamcommunity.com/profiles/76561199178473744/recommended/548430/?l=schinese"
      },
      {
        "id": "227132216",
        "votes": 16,
        "date": "2026-06-04",
        "note": "遇到频繁报错，有一次十分钟内就闪退了两次。",
        "url": "https://steamcommunity.com/profiles/76561199073669009/recommended/548430/?l=schinese"
      }
    ]
  },
  "steam550": {
    "appId": 550,
    "summary": "想打原版丧尸，随机进个房却发现自己要开始修仙。",
    "items": [
      {
        "id": "119696798",
        "votes": 47,
        "date": "2022-07-29",
        "note": "新人还不熟悉玩法，就容易被队友嫌弃。",
        "url": "https://steamcommunity.com/profiles/76561198326833224/recommended/550/?l=schinese"
      },
      {
        "id": "77581143",
        "votes": 36,
        "date": "2020-10-15",
        "note": "想玩原版合作，却屡次匹配到改玩法的房间，希望能筛选。",
        "url": "https://steamcommunity.com/profiles/76561198999190707/recommended/550/?l=schinese"
      }
    ]
  },
  "steam1568590": {
    "appId": 1568590,
    "summary": "角色说明看懂了，房间里的潜规则还得另背一套。",
    "items": [
      {
        "id": "231365272",
        "votes": 157,
        "date": "2026-07-26",
        "note": "首轮该不该拉铃等约定没写进角色说明，新人容易踩雷。",
        "url": "https://steamcommunity.com/profiles/76561199078010310/recommended/1568590/?l=schinese"
      },
      {
        "id": "214204963",
        "votes": 44,
        "date": "2025-12-26",
        "note": "碰上熟人组局，路人想靠推理换取信任很难。",
        "url": "https://steamcommunity.com/profiles/76561199074018594/recommended/1568590/?l=schinese"
      }
    ]
  },
  "steam1509960": {
    "appId": 1509960,
    "summary": "说好考验友情，有人却连异地的朋友都没连上。",
    "items": [
      {
        "id": "95597610",
        "votes": 519,
        "date": "2021-07-12",
        "note": "当时和不同地区的朋友组队时遇到了联机限制。",
        "url": "https://steamcommunity.com/profiles/76561198353946992/recommended/1509960/?l=schinese"
      },
      {
        "id": "174910919",
        "votes": 31,
        "date": "2024-09-14",
        "note": "觉得内容量没撑起售价，想看到更多后续更新。",
        "url": "https://steamcommunity.com/profiles/76561198374127730/recommended/1509960/?l=schinese"
      }
    ]
  },
  "steam1172620": {
    "appId": 1172620,
    "summary": "刚靠岸补给，回头发现自己的船已经成了别人的任务。",
    "items": [
      {
        "id": "235153812",
        "votes": 59,
        "date": "2026-09-13",
        "note": "还在岸边摸索玩法、收集补给，就遭到其他玩家袭击。",
        "url": "https://steamcommunity.com/profiles/76561198400139191/recommended/1172620/?l=schinese"
      },
      {
        "id": "240258924",
        "votes": 44,
        "date": "2026-11-15",
        "note": "能玩的时间有限，做了半天任务被人追着打尤其沮丧。",
        "url": "https://steamcommunity.com/profiles/76561198409745012/recommended/1172620/?l=schinese"
      }
    ]
  },
  "steam252490": {
    "appId": 252490,
    "summary": "出生领块石头，对面已经有枪。有人玩着玩着开始怀疑自己在上班。",
    "items": [
      {
        "id": "229654102",
        "votes": 91,
        "date": "2026-07-05",
        "note": "每天花十几个小时维护进度，感觉像在打第二份工。",
        "url": "https://steamcommunity.com/profiles/76561199771726646/recommended/252490/?l=schinese"
      },
      {
        "id": "229990808",
        "votes": 76,
        "date": "2026-07-09",
        "note": "开局装备差距大，得先找个角落偷偷发育。",
        "url": "https://steamcommunity.com/profiles/76561198044728383/recommended/252490/?l=schinese"
      }
    ]
  },
  "steam304930": {
    "appId": 304930,
    "summary": "画风是方块，联机和配置门槛可没跟着变简单。",
    "items": [
      {
        "id": "224748412",
        "votes": 43,
        "date": "2026-05-04",
        "note": "能不能和朋友一起进服务器，感觉全凭运气。",
        "url": "https://steamcommunity.com/profiles/76561198281579035/recommended/304930/?l=schinese"
      },
      {
        "id": "233831365",
        "votes": 39,
        "date": "2026-08-27",
        "note": "喜欢画风和玩法，可低配置电脑跑起来没想象中顺畅。",
        "url": "https://steamcommunity.com/profiles/76561199763306948/recommended/304930/?l=schinese"
      }
    ]
  },
  "steam381210": {
    "appId": 381210,
    "summary": "追了一整局，杀手最怕的可能还是赛后聊天框。",
    "items": [
      {
        "id": "226835497",
        "votes": 590,
        "date": "2026-05-31",
        "note": "两边阵营都常玩，输赢之外最累的是赛后还要面对嘲讽。",
        "url": "https://steamcommunity.com/profiles/76561199477761048/recommended/381210/?l=schinese"
      },
      {
        "id": "233574385",
        "votes": 234,
        "date": "2026-08-24",
        "note": "用夸张的段子吐槽杀手单排时碰到配合熟练的车队。",
        "url": "https://steamcommunity.com/profiles/76561199855949996/recommended/381210/?l=schinese"
      }
    ]
  },
  "steam1966720": {
    "appId": 1966720,
    "summary": "约朋友进公司打工，入职培训从装汉化补丁开始。",
    "items": [
      {
        "id": "238373005",
        "votes": 78,
        "date": "2026-10-23",
        "note": "觉得游戏好玩，遗憾的是迟迟没等到官方中文。",
        "url": "https://steamcommunity.com/profiles/76561199210855885/recommended/1966720/?l=schinese"
      },
      {
        "id": "243840114",
        "votes": 40,
        "date": "2026-12-15",
        "note": "重装游戏或者拉朋友入坑，都要再处理一遍中文补丁。",
        "url": "https://steamcommunity.com/profiles/76561199090447702/recommended/1966720/?l=schinese"
      },
      {
        "id": "239728966",
        "votes": 24,
        "date": "2026-11-09",
        "note": "认为本体内容偏少，能玩多久主要看队友和模组。",
        "url": "https://steamcommunity.com/profiles/76561198963681447/recommended/1966720/?l=schinese"
      }
    ]
  },
  "steam739630": {
    "appId": 739630,
    "summary": "鬼没把人吓着，换道具的新动作倒让老玩家有点慌。",
    "items": [
      {
        "id": "224849177",
        "votes": 125,
        "date": "2026-05-06",
        "note": "对新角色模型尚能接受，切换道具和点香的动作却很难适应。",
        "url": "https://steamcommunity.com/profiles/76561199681572083/recommended/739630/?l=schinese"
      },
      {
        "id": "227314721",
        "votes": 29,
        "date": "2026-06-06",
        "note": "觉得更新后的操作手感和恐怖氛围都不如以前。",
        "url": "https://steamcommunity.com/profiles/76561199379651109/recommended/739630/?l=schinese"
      }
    ]
  },
  "steam945360": {
    "appId": 945360,
    "summary": "轮到自己发言，中文输入法可能先把人送出飞船。",
    "items": [
      {
        "id": "230757197",
        "votes": 23,
        "date": "2026-07-18",
        "note": "使用中文输入法时偶尔遇到游戏崩溃。",
        "url": "https://steamcommunity.com/profiles/76561199042784550/recommended/945360/?l=schinese"
      },
      {
        "id": "228391629",
        "votes": 14,
        "date": "2026-06-20",
        "note": "在公开房碰到缺少推理的投票，也为服务器和疑似作弊头痛。",
        "url": "https://steamcommunity.com/profiles/76561199261999337/recommended/945360/?l=schinese"
      }
    ]
  },
  "steam1794680": {
    "appId": 1794680,
    "summary": "开局想玩点花的，十分钟后怪潮催你交出超级武器。",
    "items": [
      {
        "id": "121832444",
        "votes": 21,
        "date": "2022-09-06",
        "note": "后期伤害压力让人不得不追求超级武器，可选搭配变少。",
        "url": "https://steamcommunity.com/profiles/76561199213363468/recommended/1794680/?l=schinese"
      },
      {
        "id": "109719455",
        "votes": 16,
        "date": "2022-02-07",
        "note": "启动时遇到持续黑屏，没法继续玩。",
        "url": "https://steamcommunity.com/profiles/76561198087621357/recommended/1794680/?l=schinese"
      }
    ]
  },
  "steam322170": {
    "appId": 322170,
    "summary": "关卡能从头再来，进度保存可别也让我重来。",
    "items": [
      {
        "id": "50231163",
        "votes": 22,
        "date": "2019-04-20",
        "note": "本想用 Steam 存进度，改用游戏账号时又卡在邮箱验证。",
        "url": "https://steamcommunity.com/profiles/76561198286602822/recommended/322170/?l=schinese"
      },
      {
        "id": "128052444",
        "votes": 19,
        "date": "2022-12-07",
        "note": "希望编辑器和游戏性能得到改善，复杂场景对设备压力大。",
        "url": "https://steamcommunity.com/profiles/76561198879086544/recommended/322170/?l=schinese"
      }
    ]
  },
  "steam4069520": {
    "appId": 4069520,
    "summary": "本想研究果岭坡度，结果还得提防球底下有没有地雷。",
    "items": [
      {
        "id": "219162901",
        "votes": 9,
        "date": "2026-02-25",
        "note": "碰到专门在别人的球下埋地雷的对手，挫败感强。",
        "url": "https://steamcommunity.com/profiles/76561199080536485/recommended/4069520/?l=schinese"
      },
      {
        "id": "230781276",
        "votes": 6,
        "date": "2026-07-19",
        "note": "投掷道具、干扰开球的互动容易引发争执。",
        "url": "https://steamcommunity.com/profiles/76561198011163535/recommended/4069520/?l=schinese"
      }
    ]
  },
  "steam3527290": {
    "appId": 3527290,
    "summary": "约朋友轻松爬个山，结果没存档，连掉线都比摔下去吓人。",
    "items": [
      {
        "id": "214941784",
        "votes": 388,
        "date": "2026-01-03",
        "note": "缺少中途存档，失败的挫折感和想象中的休闲聚会差距大。",
        "url": "https://steamcommunity.com/profiles/76561198391678499/recommended/3527290/?l=schinese"
      },
      {
        "id": "222570178",
        "votes": 109,
        "date": "2026-04-05",
        "note": "约齐四个人，却因为联机不稳定迟迟没能顺利开局。",
        "url": "https://steamcommunity.com/profiles/76561199422355546/recommended/3527290/?l=schinese"
      }
    ]
  },
  "steam1449850": {
    "appId": 1449850,
    "summary": "新手正忙着读卡面，带他入坑的朋友已经把他送走了。",
    "items": [
      {
        "id": "243088118",
        "votes": 78,
        "date": "2026-12-05",
        "note": "卡组变化很有吸引力，但新人很容易遭遇经验悬殊的对局。",
        "url": "https://steamcommunity.com/profiles/76561199160883723/recommended/1449850/?l=schinese"
      },
      {
        "id": "234525006",
        "votes": 73,
        "date": "2026-09-05",
        "note": "用猜拳调侃先后手的影响，也吐槽更新包体积太大。",
        "url": "https://steamcommunity.com/profiles/76561199065347751/recommended/1449850/?l=schinese"
      }
    ]
  },
  "steam1817070": {
    "appId": 1817070,
    "summary": "荡蛛丝很过瘾，落地又是熟悉的那套任务。",
    "items": [
      {
        "id": "240571526",
        "votes": 103,
        "date": "2026-11-19",
        "note": "画面精美，但玩法没撑起自己对作品和价格的期待。",
        "url": "https://steamcommunity.com/profiles/76561198200209530/recommended/1817070/?l=schinese"
      },
      {
        "id": "218670172",
        "votes": 23,
        "date": "2026-02-19",
        "note": "喜欢摆荡和剧情，介意重复内容偏多、主线偏短。",
        "url": "https://steamcommunity.com/profiles/76561199780947896/recommended/1817070/?l=schinese"
      }
    ]
  },
  "steam1659420": {
    "appId": 1659420,
    "summary": "想翻滚躲子弹，角色却决定先跟墙贴一会儿。",
    "items": [
      {
        "id": "216839169",
        "votes": 93,
        "date": "2026-01-26",
        "note": "自动贴靠有时和翻滚、跳下的意图相反，反而容易中枪。",
        "url": "https://steamcommunity.com/profiles/76561199043374837/recommended/1659420/?l=schinese"
      },
      {
        "id": "234594056",
        "votes": 23,
        "date": "2026-09-06",
        "note": "想在电脑上重温更高画质，却在几个小时内多次闪退。",
        "url": "https://steamcommunity.com/profiles/76561199098310019/recommended/1659420/?l=schinese"
      }
    ]
  },
  "steam1888930": {
    "appId": 1888930,
    "summary": "末日里想活下去，还得先让游戏别闪退。",
    "items": [
      {
        "id": "219865953",
        "votes": 54,
        "date": "2026-03-05",
        "note": "觉得电脑移植版的性能优化不够。",
        "url": "https://steamcommunity.com/profiles/76561199107855570/recommended/1888930/?l=schinese"
      },
      {
        "id": "238730176",
        "votes": 45,
        "date": "2026-10-28",
        "note": "不到两小时就遇到两次卡死和一次闪退。",
        "url": "https://steamcommunity.com/profiles/76561198296762235/recommended/1888930/?l=schinese"
      }
    ]
  },
  "steam2050650": {
    "appId": 2050650,
    "summary": "更新过后，有人失去了模组，有人连村口都没进去。",
    "items": [
      {
        "id": "217481217",
        "votes": 62,
        "date": "2026-02-03",
        "note": "更新之后原先使用的一批替换模组无法正常工作。",
        "url": "https://steamcommunity.com/profiles/76561198167641649/recommended/2050650/?l=schinese"
      },
      {
        "id": "217471455",
        "votes": 53,
        "date": "2026-02-03",
        "note": "对游戏本身评价不错，却在更新后遇到启动失败。",
        "url": "https://steamcommunity.com/profiles/76561198287913382/recommended/2050650/?l=schinese"
      }
    ]
  },
  "steam1196590": {
    "appId": 1196590,
    "summary": "村口的压迫感管够，通关时却有人觉得这趟旅程太短。",
    "items": [
      {
        "id": "91605704",
        "votes": 57,
        "date": "2021-05-08",
        "note": "喜欢故事和前作的呼应，考虑到流程长度却不愿推荐原价买。",
        "url": "https://steamcommunity.com/profiles/76561199155747995/recommended/1196590/?l=schinese"
      },
      {
        "id": "197970325",
        "votes": 26,
        "date": "2025-06-23",
        "note": "开场的气氛和美术很出色，但越往后越难认同剧情逻辑。",
        "url": "https://steamcommunity.com/profiles/76561198394009636/recommended/1196590/?l=schinese"
      }
    ]
  },
  "steam883710": {
    "appId": 883710,
    "summary": "警局里的脚步声，有一大半可能是自己在来回送钥匙。",
    "items": [
      {
        "id": "230200212",
        "votes": 21,
        "date": "2026-07-11",
        "note": "解谜频繁又容易迷路，还得一路盘算弹药。",
        "url": "https://steamcommunity.com/profiles/76561198342078522/recommended/883710/?l=schinese"
      },
      {
        "id": "229346822",
        "votes": 20,
        "date": "2026-07-02",
        "note": "反复取道具再绕回原地开机关，觉得来回跑的时间太长。",
        "url": "https://steamcommunity.com/profiles/76561199353185474/recommended/883710/?l=schinese"
      }
    ]
  },
  "steam2215430": {
    "appId": 2215430,
    "summary": "风一吹就想截图，任务一开又有点似曾相识。",
    "items": [
      {
        "id": "218516263",
        "votes": 39,
        "date": "2026-02-17",
        "note": "认可画面的意境，对开放世界里重复的内容不太满意。",
        "url": "https://steamcommunity.com/profiles/76561198345839313/recommended/2215430/?l=schinese"
      },
      {
        "id": "240743887",
        "votes": 31,
        "date": "2026-11-22",
        "note": "喜欢美术、音乐和画质，介意游玩流程过于套路化。",
        "url": "https://steamcommunity.com/profiles/76561198283319540/recommended/2215430/?l=schinese"
      }
    ]
  },
  "steam1716740": {
    "appId": 1716740,
    "summary": "都能星际旅行了，换颗星球还得在菜单里层层转机。",
    "items": [
      {
        "id": "228230339",
        "votes": 108,
        "date": "2026-06-18",
        "note": "在神庙里反复追逐光球，很快耗尽了新鲜感。",
        "url": "https://steamcommunity.com/profiles/76561198077372720/recommended/1716740/?l=schinese"
      },
      {
        "id": "223819437",
        "votes": 53,
        "date": "2026-04-22",
        "note": "从一颗星球切换到另一颗，要经过太多层地图界面。",
        "url": "https://steamcommunity.com/profiles/76561198047559138/recommended/1716740/?l=schinese"
      }
    ]
  },
  "steam933110": {
    "appId": 933110,
    "summary": "游戏里要指挥千军万马，评论区里还要给兵种说明校个稿。",
    "items": [
      {
        "id": "127825139",
        "votes": 282,
        "date": "2022-12-03",
        "note": "质疑中国战役中部分兵器的用词和史实依据。",
        "url": "https://steamcommunity.com/profiles/76561198854069416/recommended/933110/?l=schinese"
      },
      {
        "id": "88186171",
        "votes": 270,
        "date": "2021-03-10",
        "note": "对郑成功铁人军的盔甲描述有异议，列出史料反驳。",
        "url": "https://steamcommunity.com/profiles/76561198872269951/recommended/933110/?l=schinese"
      }
    ]
  },
  "steam813780": {
    "appId": 813780,
    "summary": "有人下班只想自己征服一次世界，没想到单人模式也管得严。",
    "items": [
      {
        "id": "234078804",
        "votes": 30,
        "date": "2026-08-30",
        "note": "理解对战需要限制修改工具，但希望单机能自由调整玩法。",
        "url": "https://steamcommunity.com/profiles/76561198338138087/recommended/813780/?l=schinese"
      },
      {
        "id": "231041795",
        "votes": 26,
        "date": "2026-07-22",
        "note": "质疑单人游玩时启用反作弊限制的必要性。",
        "url": "https://steamcommunity.com/profiles/76561198850162089/recommended/813780/?l=schinese"
      }
    ]
  },
  "steam1142710": {
    "appId": 1142710,
    "summary": "这么多种族能选，老玩家却得先去找模组救回心爱的绿皮。",
    "items": [
      {
        "id": "217383479",
        "votes": 154,
        "date": "2026-02-02",
        "note": "觉得丰富的世界观没能转化为足够的玩法深度，太依赖社区补全。",
        "url": "https://steamcommunity.com/profiles/76561198939973643/recommended/1142710/?l=schinese"
      },
      {
        "id": "235313966",
        "votes": 95,
        "date": "2026-09-15",
        "note": "对改版后的阵营平衡失望，尤其怀念原来的绿皮玩法。",
        "url": "https://steamcommunity.com/profiles/76561199099155294/recommended/1142710/?l=schinese"
      }
    ]
  },
  "steam294100": {
    "appId": 294100,
    "summary": "殖民地开局的第一项工程，是去创意工坊列采购清单。",
    "items": [
      {
        "id": "222951455",
        "votes": 22,
        "date": "2026-04-10",
        "note": "居民行为和细节设定不合心意，习惯装大量模组再玩。",
        "url": "https://steamcommunity.com/profiles/76561199048772445/recommended/294100/?l=schinese"
      },
      {
        "id": "214128985",
        "votes": 17,
        "date": "2025-12-25",
        "note": "觉得价格偏高，内容太依赖创意工坊，性能也有改善空间。",
        "url": "https://steamcommunity.com/profiles/76561198405293210/recommended/294100/?l=schinese"
      }
    ]
  },
  "steam427520": {
    "appId": 427520,
    "summary": "有人把自动化玩明白了，却始终没等来想要的折扣。",
    "items": [
      {
        "id": "119176480",
        "votes": 238,
        "date": "2022-07-21",
        "note": "喜欢游戏本身，对当时不同地区的价格调整不满意。",
        "url": "https://steamcommunity.com/profiles/76561198318403442/recommended/427520/?l=schinese"
      },
      {
        "id": "119447004",
        "votes": 61,
        "date": "2022-07-25",
        "note": "原本接受长期不打折，却对后来涨价特别失望。",
        "url": "https://steamcommunity.com/profiles/76561198426277274/recommended/427520/?l=schinese"
      }
    ]
  },
  "steam526870": {
    "appId": 526870,
    "summary": "想当自动化大亨，结果先当上了厂里的值班电工。",
    "items": [
      {
        "id": "134531407",
        "votes": 19,
        "date": "2023-03-12",
        "note": "早期生物燃料供电经常跳闸，中期卡车运输也难以安排。",
        "url": "https://steamcommunity.com/profiles/76561198147680731/recommended/526870/?l=schinese"
      },
      {
        "id": "116674518",
        "votes": 15,
        "date": "2022-06-08",
        "note": "一开始很喜欢画风，体验到中期却觉得升级和蓝图等需求迟迟没跟上。",
        "url": "https://steamcommunity.com/profiles/76561198374930514/recommended/526870/?l=schinese"
      }
    ]
  },
  "steam108600": {
    "appId": 108600,
    "summary": "辛辛苦苦躲过了尸潮，存档却没躲过下一次小更新。",
    "items": [
      {
        "id": "239826143",
        "votes": 464,
        "date": "2026-11-10",
        "note": "担心小更新破坏模组兼容，连带影响原有存档。",
        "url": "https://steamcommunity.com/profiles/76561199074057642/recommended/108600/?l=schinese"
      },
      {
        "id": "233916791",
        "votes": 297,
        "date": "2026-08-29",
        "note": "频繁热修增加了模组维护负担，中文体验也让人失望。",
        "url": "https://steamcommunity.com/profiles/76561198446283232/recommended/108600/?l=schinese"
      }
    ]
  },
  "steam2399830": {
    "appId": 2399830,
    "summary": "养恐龙之前，先得给硬盘留块够大的栖息地。",
    "items": [
      {
        "id": "227457173",
        "votes": 382,
        "date": "2026-06-08",
        "note": "碰到更新失败后，只能删除游戏再重新下载。",
        "url": "https://steamcommunity.com/profiles/76561199585482884/recommended/2399830/?l=schinese"
      },
      {
        "id": "243546587",
        "votes": 312,
        "date": "2026-12-11",
        "note": "一次更新提示的空间需求远超玩家预期。",
        "url": "https://steamcommunity.com/profiles/76561198416013565/recommended/2399830/?l=schinese"
      }
    ]
  },
  "steam1326470": {
    "appId": 1326470,
    "summary": "有人能硬扛野人，却扛不住洞里一声蝙蝠叫。",
    "items": [
      {
        "id": "227390588",
        "votes": 163,
        "date": "2026-06-07",
        "note": "蝙蝠音效来得突然又响，比怪物本身更吓人。",
        "url": "https://steamcommunity.com/profiles/76561199781478682/recommended/1326470/?l=schinese"
      },
      {
        "id": "227684673",
        "votes": 64,
        "date": "2026-06-11",
        "note": "喜欢联机氛围，建造系统却让专心盖房子的玩家很难受。",
        "url": "https://steamcommunity.com/profiles/76561199492257335/recommended/1326470/?l=schinese"
      }
    ]
  },
  "steam242760": {
    "appId": 242760,
    "summary": "一个人进洞怕怪物，一群人进洞怕队友掉线回不来。",
    "items": [
      {
        "id": "61419410",
        "votes": 1244,
        "date": "2020-01-06",
        "note": "觉得当时的价格比自己此前看到的高了不少，想再等等。",
        "url": "https://steamcommunity.com/profiles/76561198357391541/recommended/242760/?l=schinese"
      },
      {
        "id": "55106585",
        "votes": 601,
        "date": "2019-09-14",
        "note": "喜欢和朋友建家探洞，联机中途掉线后却很难重连。",
        "url": "https://steamcommunity.com/profiles/76561198282681388/recommended/242760/?l=schinese"
      }
    ]
  },
  "steam648800": {
    "appId": 648800,
    "summary": "独自漂流最心疼的，是辛苦捞上来的东西一倒地又没了。",
    "items": [
      {
        "id": "217164028",
        "votes": 123,
        "date": "2026-01-30",
        "note": "前期捞资源很上头，木筏扩大后收集越来越费时间。",
        "url": "https://steamcommunity.com/profiles/76561198812096211/recommended/648800/?l=schinese"
      },
      {
        "id": "235417573",
        "votes": 102,
        "date": "2026-09-17",
        "note": "单人复活要损失物品，回退世界也没能恢复自己的背包。",
        "url": "https://steamcommunity.com/profiles/76561198190052315/recommended/648800/?l=schinese"
      }
    ]
  },
  "steam632360": {
    "appId": 632360,
    "summary": "说好并肩打怪，开局钱包就先把队伍分出了贫富差距。",
    "items": [
      {
        "id": "237278925",
        "votes": 180,
        "date": "2026-10-09",
        "note": "已经拥有本体，想补齐新内容时却享受不到捆绑优惠。",
        "url": "https://steamcommunity.com/profiles/76561198301433403/recommended/632360/?l=schinese"
      },
      {
        "id": "220893881",
        "votes": 67,
        "date": "2026-03-17",
        "note": "联机金币各管各的，先发育起来的队友容易越跑越远。",
        "url": "https://steamcommunity.com/profiles/76561198258968447/recommended/632360/?l=schinese"
      }
    ]
  },
  "steam1240440": {
    "appId": 1240440,
    "summary": "有人打完合作战役嫌剧情不够好，有人打完多人开始怀疑队友是机器人。",
    "items": [
      {
        "id": "127643372",
        "votes": 195,
        "date": "2022-12-01",
        "note": "历代都打过传奇难度，和朋友通关这代后对故事尤其失望。",
        "url": "https://steamcommunity.com/profiles/76561198188758003/recommended/1240440/?l=schinese"
      },
      {
        "id": "113513419",
        "votes": 191,
        "date": "2022-04-08",
        "note": "认可多人对战，顺带吐槽匹配到的队友表现不太像真人。",
        "url": "https://steamcommunity.com/profiles/76561198088114468/recommended/1240440/?l=schinese"
      }
    ]
  },
  "steam1057090": {
    "appId": 1057090,
    "summary": "画面美得想停下来看看，真停住了却是因为找不到路。",
    "items": [
      {
        "id": "236148183",
        "votes": 23,
        "date": "2026-09-25",
        "note": "喜欢音乐、画面和玩法，卡关时却不得不翻攻略。",
        "url": "https://steamcommunity.com/profiles/76561199244465817/recommended/1057090/?l=schinese"
      },
      {
        "id": "236135608",
        "votes": 14,
        "date": "2026-09-25",
        "note": "首次游玩时缺少引导，美术和音乐带来的兴致慢慢被磨掉。",
        "url": "https://steamcommunity.com/profiles/76561198771560574/recommended/1057090/?l=schinese"
      }
    ]
  },
  "steam387290": {
    "appId": 387290,
    "summary": "老玩家重回森林，新内容没多远，旧存档倒是留在了原地。",
    "items": [
      {
        "id": "22683564",
        "votes": 28,
        "date": "2016-04-28",
        "note": "新增流程比预期短，原版存档和成就又没法直接继承。",
        "url": "https://steamcommunity.com/profiles/76561198217498568/recommended/387290/?l=schinese"
      },
      {
        "id": "22681555",
        "votes": 25,
        "date": "2016-04-28",
        "note": "认为终极版与原版太像，已经玩过的人没必要重复购买。",
        "url": "https://steamcommunity.com/profiles/76561198164964084/recommended/387290/?l=schinese"
      }
    ]
  },
  "steam1967430": {
    "appId": 1967430,
    "summary": "限时推理够刺激，猜不出物件之间的关系就只剩倒计时了。",
    "items": [
      {
        "id": "141118616",
        "votes": 35,
        "date": "2023-07-02",
        "note": "认可重制版的画面和音乐，对字体与定价有保留。",
        "url": "https://steamcommunity.com/profiles/76561198354538684/recommended/1967430/?l=schinese"
      },
      {
        "id": "141112415",
        "votes": 12,
        "date": "2023-07-02",
        "note": "觉得部分谜题的因果关系太弱，很难靠推理找到正确操作。",
        "url": "https://steamcommunity.com/profiles/76561198250306010/recommended/1967430/?l=schinese"
      }
    ]
  },
  "steam1272080": {
    "appId": 1272080,
    "summary": "想一个人干票大的，没想到第一道锁是网络连接。",
    "items": [
      {
        "id": "216069966",
        "votes": 87,
        "date": "2026-01-16",
        "note": "技能改版的方向反复，觉得本体和追加武器的体验差距大。",
        "url": "https://steamcommunity.com/profiles/76561198219909927/recommended/1272080/?l=schinese"
      },
      {
        "id": "239501011",
        "votes": 48,
        "date": "2026-11-06",
        "note": "想先试试单人战役，反复遇到网络连接失败。",
        "url": "https://steamcommunity.com/profiles/76561199205492001/recommended/1272080/?l=schinese"
      }
    ]
  }
}

export function reviews20(id) {
  if (!Object.hasOwn(data, id)) return null
  const { appId, summary, items } = data[id]
  return {
    appId,
    summary,
    asOf,
    url: `https://store.steampowered.com/app/${appId}/?l=schinese#app_reviews_hash`,
    items: items.map(item => ({ ...item, language: 'schinese' })),
  }
}
