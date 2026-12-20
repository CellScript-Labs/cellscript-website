# Lock 脚本的 LS-IDL

钱包要知道某个 Lock 的见证该怎么编码。LS-IDL 把这份说明和部署的程序绑定起来。即使只在 JSON 末尾加一个换行，摘要也会变。

## 固定原始文件 {#validate}

先定稿 `idl.json`，保留原来的字节顺序、空格和换行。校验失败就修正文件，再从没有绑定过的程序重新开始。

```bash
cellc artifact ls-idl validate --idl idl.json --json
```

## 绑定一次 {#bind}

绑定后的文件在原程序末尾追加原始 IDL 的 SHA-256。用这份新文件重新计算部署身份。若仍部署旧程序，就没有带上这份承诺。

```bash
cellc artifact ls-idl bind \
  --idl idl.json \
  --executable build/demo-lock \
  --output build/demo-lock.ls-idl \
  --json
```

## 准备提交注册表 {#bundle}

用 `cellc artifact ls-idl bundle` 打包，传入绑定后的程序、原始 IDL、源码修订号和实际工具链。检查生成的 `Artifact.toml`。发布后，在目标网络记录这份程序的部署证据。

```bash
cellc publish \
  --artifact-manifest Artifact.toml \
  --dry-run \
  --json
```

## 查回同一份接口 {#fetch}

查询时使用实际脚本身份。下例假定主网的 `data1`。下载后逐字节比较。结果不同时先核对网络和哈希类型，别先拿去重新排版。也可以用[接口查询页](/registry/LS-IDL)。

~~~bash
cellc artifact ls-idl fetch --code-hash "$CODE_HASH" --hash-type data1 --network mainnet --output fetched-idl.json --json
cmp idl.json fetched-idl.json
~~~
