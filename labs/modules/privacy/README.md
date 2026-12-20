# Isolated privacy and recovery checks

仅含独立逻辑与虚构样本。未接入正式工程。网页与 GPT 应分别验证，不增加日常输入。备份先写入、回读并比对，再更新引用。此处无真实存储实现。

From the repository root run `node --test labs/tests/privacy.test.mjs`. The tests use synthetic identifiers and an in-memory adapter. A preflight cannot prove gateway authenticity. The caller must supply trusted identities. A real adapter must bind objects to the correct owner, verify integrity and atomically publish the reference. These modules have no site or database dependencies.
