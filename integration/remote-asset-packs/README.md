# 远程素材

只分发必装核心 ZIP 和可选 Live2D 衣橱 ZIP。两者离线可装；安装后本机缓存，不随开局、切图或打开衣橱重复下载。阅读字体无需单独安装。

## 发布配置

- `UNREAD_CITY_ASSET_RELEASE_TAG`：对应这次构建的确切发布标签，例如 `lite-v0.4.0-rc7`。不使用 latest。正式构建时若同时配置远程素材，PNG 与 ZIP 要来自同一次构建。
- `UNREAD_CITY_ASSET_RELEASE_REPO`：默认角色卡仓库，供浏览器下载的 GitHub Release 链接。发行流程将附上核心素材和 Live2D 衣橱 ZIP。
- `UNREAD_CITY_ASSET_MIRROR_ROOT`：可选 HTTPS 静态镜像根目录。卡内直接下载要求服务器允许跨域读取，无需 Cookie 或认证，直链不能重定向。用 GitHub Actions 时可通过同名仓库变量配置，只在手动发行时注入。
- 镜像上保持 `根目录/标签/文件名`，两个文件名与 Release 一致：`unread-city-<标签>-assets.zip`、`unread-city-live2d.zip`。镜像文件不由此脚本自动上传。如果没配置镜像，仍可点 GitHub 链接下载已选的 ZIP，再导入；没提供发行标签的本地构建保持纯离线入口。

直装只有点击才下载，不带凭据、不跟随重定向。按构建时的字节数检查完整性，随后走原有清单和文件 SHA-256 校验；ZIP 中的文件不会被执行。可取消下载、断线后重试，也可改回手动导入。浏览器跨域提示不会绕过。
