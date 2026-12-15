/**
 * Props 签名快照提取
 * ---------------------------------------------------------------------------
 * 发布产物需要一份不依赖运行时的签名清单：属性名、类型与是否必填。这里用
 * 轻量解析器读取 `.tsx` 源码中的 `*Props` 接口；文档站的 Props 表由
 * TypeScript Compiler API 生成，二者字段保持一致，便于发布前对比。
 */

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

function matchingBrace(source, start) {
  let depth = 0;
  let quote = null;
  for (let index = start; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (char === "\\") index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function parseMembers(body) {
  const members = [];
  let pending = "";
  for (const rawLine of body.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//") || line.startsWith("*")) continue;
    pending += `${pending ? " " : ""}${line}`;
    if (!/[;,]$/.test(line) && !/[|&<(:,]$/.test(line)) {
      // 没写分号的接口成员：一行一个。
      const match = pending.match(/^(?:readonly\s+)?([A-Za-z_$][\w$]*|"[^"]+"|'[^']+')\s*(\?)?\s*:\s*(.+?)\s*;?$/);
      if (match) {
        members.push({
          name: match[1].replace(/^["']|["']$/g, ""),
          optional: Boolean(match[2]),
          type: match[3].replace(/\s+/g, " ").trim(),
        });
        pending = "";
      }
    } else if (/;/.test(line)) {
      const match = pending.match(/^(?:readonly\s+)?([A-Za-z_$][\w$]*|"[^"]+"|'[^']+')\s*(\?)?\s*:\s*([\s\S]+?)\s*;$/);
      if (match) {
        members.push({
          name: match[1].replace(/^["']|["']$/g, ""),
          optional: Boolean(match[2]),
          type: match[3].replace(/\s+/g, " ").trim(),
        });
      }
      pending = "";
    }
  }
  return members;
}

function parseFile(source) {
  const text = stripComments(source);
  const interfaces = new Map();
  const interfacePattern = /(?:export\s+)?interface\s+(\w+)\b([^{]*)\{/g;
  let match = interfacePattern.exec(text);
  while (match) {
    const open = match.index + match[0].length - 1;
    const close = matchingBrace(text, open);
    if (close >= 0) {
      const extendsMatch = match[2].match(/extends\s+([\s\S]+)$/);
      interfaces.set(match[1], {
        heritage: extendsMatch ? [extendsMatch[1].replace(/\s+/g, " ").trim()] : [],
        members: parseMembers(text.slice(open + 1, close)),
      });
    }
    match = interfacePattern.exec(text);
  }

  const typePattern = /(?:export\s+)?type\s+(\w+Props)[^=]*=\s*\{/g;
  match = typePattern.exec(text);
  while (match) {
    const open = match.index + match[0].length - 1;
    const close = matchingBrace(text, open);
    if (close >= 0) {
      interfaces.set(match[1], {
        heritage: [],
        members: parseMembers(text.slice(open + 1, close)),
      });
    }
    match = typePattern.exec(text);
  }

  // type XProps = ComponentPropsWithoutRef<typeof Primitive.Root> 这类别名没有
  // 自己的成员，但继承来源要保留在快照里，方便对比时提示。
  const aliasPattern = /(?:export\s+)?type\s+(\w+Props)[^=]*=\s*([^;{}\n]+);/g;
  match = aliasPattern.exec(text);
  while (match) {
    if (!interfaces.has(match[1])) {
      interfaces.set(match[1], {
        heritage: [match[2].replace(/\s+/g, " ").trim()],
        members: [],
      });
    }
    match = aliasPattern.exec(text);
  }

  // 同一文件内的本地基接口（如 ToggleGroupBase）把成员并入派生签名，
  // 外部继承（Radix / HTML 属性）仍保留在 heritage 里。
  const mergeLocal = (name, seen = new Set()) => {
    const signature = interfaces.get(name);
    if (!signature || seen.has(name)) return signature;
    const nextSeen = new Set(seen).add(name);
    const external = [];
    const members = [...signature.members];
    for (const heritage of signature.heritage) {
      // 联合别名（A | B）与单个本地基接口都要展开；外部工具类型保留在 heritage。
      for (const part of heritage.split("|").map((value) => value.trim()).filter(Boolean)) {
        const baseName = part.replace(/<[\s\S]*$/, "").trim();
        const base = mergeLocal(baseName, nextSeen);
        if (base) members.push(...base.members);
        else external.push(part);
      }
    }
    return { heritage: external, members };
  };
  for (const name of [...interfaces.keys()]) {
    interfaces.set(name, mergeLocal(name));
  }
  return interfaces;
}

function pascalCase(name) {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/**
 * 提取一个 registry item 的主 Props 签名。
 * @param {Array<{ path: string; content: string }>} files registry item 的文件列表
 * @param {string} itemName registry item 名称
 */
export function extractSignature(files, itemName) {
  const all = new Map();
  for (const file of files) {
    if (!file.path.endsWith(".tsx")) continue;
    for (const [name, signature] of parseFile(file.content)) {
      if (!all.has(name)) all.set(name, signature);
    }
  }

  const preferred =
    all.get(`${pascalCase(itemName)}Props`) ??
    all.get("Props") ??
    null;
  const propsEntries = [...all.entries()].filter(([name]) => /Props$/.test(name));
  const chosen = preferred
    ? [[`${pascalCase(itemName)}Props`, preferred]]
    : propsEntries.length > 0
      ? propsEntries
      : [...all.entries()];

  const members = [];
  const heritage = [];
  for (const [, signature] of chosen) {
    members.push(...signature.members);
    heritage.push(...signature.heritage);
  }

  const unique = [];
  const seen = new Set();
  for (const member of members) {
    if (seen.has(member.name)) continue;
    seen.add(member.name);
    unique.push(member);
  }

  return {
    typeName: preferred ? `${pascalCase(itemName)}Props` : null,
    heritage: [...new Set(heritage)],
    members: unique,
  };
}
