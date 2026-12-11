# 星见丘大学

校园楼宇、房间和门前位置在 `src/runtime/university-campus.ts`。二维图与旅行结算共用 `university-walks.ts` 的步道。楼层、可通行房门和室内移动沿用 `home-floor-plan.ts`。

专业与科目保留在 `academics.ts`。课时、教学日、考试周在 `university-term.ts`，出勤、作业、研讨和成绩在人物的 `academics.coursework`。旧人物档可直接保留原有学科进度。

`university-routines.ts` 将学生和教职员排入真实房间。人物与学院介绍收录在世界书，叙事获取当前地点、在场人物与当期学业记录。端到端状态用例见 `tests/university-life.test.ts`。
