# 自动检查源码

做自动修正时，先拿到文件名、位置和诊断码。一次只验证一个改动，其他输入保持不变。

## 获取结构化诊断 {#inspect}

在包目录执行检查，把目标配置、编译器身份和结果一起保存。先处理第一处能定位的问题，再看后面的连带报错。查询时换成编译器真正返回的错误码。

~~~bash
cellc check --target-profile ckb --json
cellc explain E0014
cellc constraints . --target-profile ckb --json
~~~

## 试一次修正 {#example}

假设写了 `difference(spent: a, received: b)`。两个名字都对，顺序却可能错了。若声明把 `received` 放在首位，就改为 `difference(received: b, spent: a)`。调换顺序时，数值要跟原来的含义走。再跑一次检查，用两个不同的数做测试。

## 接入 cellscript-mcp {#mcp}

服务端调用项目的 `cellc`。用 `cellscript_command_tree` 查可用命令，`cellscript_check` 和 `cellscript_explain` 查错误。再用约束、布局和协议工具核对修改的影响。默认工具读取项目信息。发布、签名和部署各有单独的操作流程。

## 什么时候该停 {#stop}

同一条诊断重复出现又没有新线索时，留下报错范围和能复现问题的最小改动。编译通过后再跑[场景测试](/docs/artifacts/#scenarios)。签名交易是否成立要另外验证。
