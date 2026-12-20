# 动作与锁

动作检查提议中的变更。构建配置说明它在哪里执行、各个角色对应哪些 Cell、怎样选中入口。Lock 则决定受它保护的输入能否花掉。

## 金库换主人 {#replace}

`before` 是旧金库，`after` 是拟创建的后继。接收人成为新持有人，同时成为 Lock 的目标。余额、Type Script 和容量不变。

```cellscript
module tutorial::vault;

resource Vault has store, create, consume, replace, relock, burn {
    owner: Address,
    balance: u64,
}

action handover(
    input before: Vault,
    witness recipient: Address,
    output after: Vault,
) {
    require before.balance > 0;
    replace before -> after {
        data = same except {
            owner = recipient,
        };
        lock = exact(recipient);
        type_script = same;
        capacity = same;
    }
}
```

## 选定执行范围 {#artifact}

上面的交接动作可以在 `Cell.toml` 中这样配置。固定分组采用一种布局，根据角色确定准确数量。组内坐标从当前组开始数，交易绝对坐标则从整笔交易开始数。覆盖范围交给动作定义时，动作自己要把范围查全。

```toml
[[artifacts]]
name = "handover"
context = { kind = "type-group" }
bindings = "group-relative"
coverage = "fixed-group"
layout = "Vault"
dispatch = "single-entry"
entry = "handover"
```

## 创建、合并和终止 {#lifecycle}

下面三个动作对输出有不同要求。合并要保持总量，关闭要按选定的规则证明后继不存在。这里的发行只演示怎样约束输出，实际发行还要查权限。

```cellscript
module tutorial::token_lifecycle;

resource Token has store, create, consume, burn {
    amount: u64,
}

action issue(witness recipient: Address, output issued: Token) {
    fresh issued {
        data { amount = 7, };
        identity = none;
        lock = exact(recipient);
    }
}

action merge(
    input left: Token,
    input right: Token,
    witness recipient: Address,
    output merged: Token,
) {
    pool value_flow {
        inputs { left, right, };
        outputs { merged, };
        data { amount = conserve, };
        lock { merged = exact(recipient), };
    }
}

action close(input token: Token) {
    retire token {
        absence = singleton_type;
    }
}
```

## 按标签选动作 {#dispatch}

`single-entry` 直接执行选定的入口。使用 `policy-witness-v1` 时，标签决定执行哪个动作以及怎样读参数。固定组保持共同布局和准确数量，按交易绝对位置绑定的动作则可以各自选择角色。组装交易时要对照整个 Type 组实际使用的见证核对标签。

## 花费权限从哪里来 {#lock-entries}

`lock` 可以读取 `protected` 输入、`lock_args` 和 `witness`，结果隐含为布尔值。通过 Lock 组的构建配置选定它。用户填的地址与记录中的地址相同，只能说明两个值相等。还得核实真正的签名或授权输入。
