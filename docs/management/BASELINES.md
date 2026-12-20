# 辅助研发基线
下表记录历史提交，名称为预定 Git 标签。没有正式产品版本发布。

|标签名|对象|源码|
|---|---|---|
|lab-v0.1.0-alpha|M00|[3299633](https://github.com/Takerukurusu/Takeru-Monogatari/commit/3299633e0f85d7e4cda8c24a92e9dccae1540c62)|
|lab-v0.2.0-alpha|M01|[60a9ca9](https://github.com/Takerukurusu/Takeru-Monogatari/commit/60a9ca94c8e60ca3e120eb54cb251241c805434f)|
|lab-v0.2.1-alpha|M01.1 初版|[97d16a0](https://github.com/Takerukurusu/Takeru-Monogatari/commit/97d16a077eafb9f6f7ffbf98d9d23724d6103d63)|

在已验证来源且完成认证的完整克隆中可用以下命令，仅推送指定引用，不覆盖已有标签。

```sh
git push --atomic https://github.com/Takerukurusu/Takeru-Monogatari.git 3299633e0f85d7e4cda8c24a92e9dccae1540c62:refs/tags/lab-v0.1.0-alpha 60a9ca94c8e60ca3e120eb54cb251241c805434f:refs/tags/lab-v0.2.0-alpha 97d16a077eafb9f6f7ffbf98d9d23724d6103d63:refs/tags/lab-v0.2.1-alpha
```
整合前主页 07c2a4f，辅助分支 0ea662b。回退先在独立分支复核差异，不重置共享历史。不涉及线上数据。
