# 打工与专业兼职

都是 `src/runtime/location-services.ts` 里带 `payout` 的地点活动：整班做完才发工资，走和工地打工相同的报价与结算（营业时间、精力、余额上限、户外天气）。玩家点面板和模型提出 `location_service` 走同一条路。

## 通用打工

| id | 地点 | 时长 | 工资 | 备注 |
| --- | --- | --- | --- | --- |
| `convenience-cashier-shift` | 便利店 | 4 小时 | 4,800 | 24 小时营业 |
| `otsuka-diner-floor-shift` | 大塚站前家庭餐厅 | 4 小时 | 5,200 | 含员工餐（饱腹 +35） |
| `ring-desk-shift` | RiNG 前台 | 4 小时 | 5,600 | 11:00–22:00，最晚 18:00 开工 |

## 专业兼职

`majorId` 限定只给本专业的主角列出；`requiredSubject` 要求指定科目达到 120 学习点（入门阶段完成），没达到时面板显示还差多少。专业 app 的“专业兼职”一栏（计算机在终端里用 `/job`）列出本专业的工作、地点、营业状态和要求。

| 专业 | id | 地点 | 工资（2 小时） | 要求科目 |
| --- | --- | --- | --- | --- |
| 计算机 | `major-job-cs-web` | 书架咖啡馆 | 4,000 | 程序设计 |
| 法学 | `major-job-law-clerk` | 枫庭律师事务所 | 3,600 | 法律基础 |
| 音乐 | `major-job-music-demo` | 御茶水乐器街 | 3,400 | 基础乐理 |
| 汉语言 | `major-job-lit-catalog` | 神保町旧书店街 | 3,000 | 古代文学 |
| 数学 | `major-job-math-tutor` | 书架咖啡馆 | 3,600 | 微积分 |
| 经济 | `major-job-econ-books` | 杂司谷二丁目超市 | 3,200 | 经济统计 |
| 设计 | `major-job-design-popup` | 原宿·表参道 | 3,600 | 视觉传达 |
| 心理 | `major-job-psych-intake` | 街区全科诊所 | 3,200 | 普通心理学 |
| 生物 | `major-job-bio-guide` | 阳光水族馆 | 3,200 | 生态学 |

计算机原有的工地“后端开发”招聘也改用 `majorId` 限定，不设科目要求。
