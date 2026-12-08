# 快进一周

在角色卡的「更多选项」里点「快进一周」。生成回顾时不改存档；确认后才把时钟和四个视角一起写入。已有日历安排、已接受邀约、正式演出和首次大学报到截短窗口；进行中的庭审或演出不能跳过。前一个存档与新存档在同一聊天变量写入，可在菜单导出最近一次快进前的世界状态。导出的是世界存档，不包含单独保管的长期记忆库、凭据或原生聊天。

每次主动预览走一次当前叙事引擎的独立文本生成。确认无需再生成。没有输出验证段、模型裁判或自动重试；前端只解析 JSON 并在本地检查时间边界、人物和字段。稿子不会直接改账本、好感、位置、短信或日程；明确发生的短对白进入亲历者各自的小说上下文，私人近况留在各自视角。已有后台生活、日历和账本规则沿游戏时钟结算。正常游戏已启用的独立后台功能仍按各自规则运行。

## 请求

自定义 Chat Completions 的 HTTP 外层是 `{model, stream:false, messages:[{role:"system",content:规则},{role:"user",content:JSON.stringify(下方对象)}]}`。Responses 则使用 `{model, store:false, input:[...]}`，每条内容采用现有的 `input_text`。酒馆使用 `generateRaw`，只传这两段，关闭原生聊天历史、作者注释和预设。

system 是短写作规则与返回 JSON 的字段说明，见 `src/runtime/week-skip.ts`。按当前窗口构造的 user 数据形状如下，示例只展开一位，实际始终包含四位。分钟以游戏第 1 日 00:00 为 0。

```json
{
  "fromMinute": 600,
  "toMinute": 6240,
  "scheduledStop": {"at": 6240, "reason": "大学报到日"},
  "from": "2025-08-28 10:00",
  "to": "2025-09-01 08:00",
  "active": "soyo",
  "cast": [
    {
      "id": "soyo",
      "name": "长崎素世",
      "location": "长崎家",
      "major": null,
      "knownContacts": [{"name":"千早爱音","relation":"朋友","profile":"熟悉的乐队成员"}],
      "recentStory": ["昨天排练后各自回家。"],
      "recentJournal": ["整理了乐谱。"]
    }
  ]
}
```

`scheduledStop` 没有则为 `null`。每人最多传 8 个联系人短资料、3 条最近剧情（优先采用玩家认可的摘要）和 2 条日志。不发送完整世界书、完整聊天、手机原始会话或存档。

## 返回

```json
{
  "events": [{
    "at": 2160,
    "title": "试着慢一点",
    "summary": "素世和祥子商量了旧曲的速度。",
    "present": ["soyo", "sakiko"],
    "dialogue": [{"speaker":"soyo","text":"我们先慢一点，再来一遍吧。"}]
  }],
  "viewpoints": {
    "soyo":{"update":"重新整理了旧曲的谱。","next":""},
    "sakiko":{"update":"对新版编曲有了想法。","next":""},
    "emma":{"update":"","next":""},
    "renako":{"update":"","next":""}
  },
  "stop": null
}
```

`stop` 可用 `{at,owner,reason}` 提前停在需要玩家出面的节点。这个节点只是待处理线索，不执行后续决定。事件和台词只交给 `present` 里的视角；未参与者可在自己确实得知时才从自己的摘要承接。回顾是玩家视角，可查看所有人的概况。
