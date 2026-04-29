---
title: "Wiki Schema"
type: index
date: 2026-04-29
source: ""
tags: []
related: []
created: 2026-04-29
updated: 2026-04-29
---

# Wiki Schema

## YAML Frontmatter（必填）

所有页面必须以如下 frontmatter 开头：

title: "页面标题"
type: letter-summary | interview-summary | concept | company | person | insight | index
date: YYYY-MM-DD
source: "原始文件路径"
tags: []
related: []
created: YYYY-MM-DD
updated: YYYY-MM-DD

## 摘要页结构

# 标题
## 核心要点
## 详细摘要
## 提到的概念
## 提到的公司
## 提到的人物
## 原文金句

## 双向链接规则

使用 [[实体名]] 格式，按名称长度降序匹配，避免自链接，跳过标题行和代码块。
