# Poppin’Party Live2D 接入（构建准备）

来源：Zis30axs/dsh-live2d-poppinparty @ 463d0f2d4816dc2a51f571713266307695690067。上游 README 声明 469 套、仅供个人学习研究；本分支仅包含导入代码，不宣称素材再分发授权。

首批选择五人各六套：常服、夏季/冬季便服、夏季/冬季校服、默认演出服。人物 ID 采用现有世界人物 ID；源 038 多惠与旧 MyGO 038 乐奈互不覆盖，服装 ID 加 pp_ 前缀。衣着描述只使用可从文件名确认的大类，尚未视觉复核。明日香与真奈不在来源中。

在具备已获许可的本地素材 checkout 和目标仓库的环境执行：

```sh
git clone https://github.com/Zis30axs/dsh-live2d-poppinparty ../dsh-live2d-poppinparty
git -C ../dsh-live2d-poppinparty checkout 463d0f2d4816dc2a51f571713266307695690067
python scripts/import_poppinparty_live2d.py ../dsh-live2d-poppinparty
python scripts/verify_live2d_extension.py
npx vitest run tests/poppinparty-live2d-identity.test.ts tests/live2d-ensemble.test.ts
npm run build
```

导入器读取既有 94 套 ZIP、校验其 SHA-256、追加 30 套，重建 manifest/pack.json 与 ZIP。保留 15 MB 附属包空间；超过 85 MB 不写入新包。完整 extras 构建仍受原有 100 MB 限制。需重新构建卡和 extras 以同步清单哈希，不能把新版 ZIP 直接装入旧卡。

目前未运行真实二进制导入、构建或渲染测试，不应合并发布前宣称完成。
