# 不变量与 ProofPlan

一条守恒规则只要漏看一个输出，账就可能算错。先圈定哪些 Cell 算在内，再查清这条规则由哪段程序执行。

## 写清范围 {#the-core-rule}

这条声明要求当前 Type 组的输入总量等于输出总量。`trigger` 指触发时机，`scope` 划定范围，`reads` 列出读取的视图。聚合对象省略范围时沿用外层约定。显式写出的视图必须与这个约定一致。

```cellscript
invariant token_amount_conservation {
    trigger: type_group;
    scope: group;
    reads: group_inputs<Token>.amount, group_outputs<Token>.amount;

    assert_sum(group_outputs<Token>.amount) == assert_sum(group_inputs<Token>.amount);
}
```

## 该查哪些 Cell {#scopes}

入口用 `explicit_entry`，花费检查用 `lock_group`，资产规则用 `type_group`。再选择只看选中的 Cell、整个组或整笔交易，对应 `selected_cells`、`group` 和 `transaction`。只查动作选中的两个输出，就无法排除第三个输出里的重复编号。

## 总量、唯一性和逐项检查 {#aggregate-primitives}

`assert_sum` 用来比较总量。`assert_conserved` 要求守恒，`assert_delta` 说明允许的差额。`assert_distinct` 排除重复值，`assert_singleton` 要求唯一。逐项条件用有限范围的 `forall`。总和是 10，不能说明每项都大于零。

```cellscript
invariant positive_outputs {
    trigger: type_group;
    scope: group;
    reads: group_outputs<Token>.amount;

    forall token in group_outputs<Token> {
        require token.amount > 0;
    }
}
```

## 查明谁在执行 {#inspect-proofplan-output}

在仓库根目录执行下面的命令，对照[同一份源码](/playground/?example=scopedInvariant)。找到入口、视图和每条义务的状态。这个例子的金额旁边还有币种符号，把整个 16 字节读成一个金额就会把符号也算进去。仅有声明，不能保证守恒检查真的执行了。

```bash
cargo run --locked --bin cellc -- explain proof \
  examples/language/verification/scoped_invariant.cell \
  --target riscv64-elf \
  --target-profile ckb
```

## 漏了一条检查怎么办 {#coverage}

只出现在元数据里的声明，还得找到实际执行它的地方。查选中动作的成功分支，再构造一笔只违反这一条的交易。需要构建器提供证据时，分别试缺少见证和内容看似合理但值不对的见证。要让未解决的运行义务直接中止检查，可以用 `cellc check --deny-runtime-obligations`。
