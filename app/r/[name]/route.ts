import { readFile } from "node:fs/promises";
import path from "node:path";
import { getRegistryItem, registry } from "@/registry/registry";

export const dynamic = "force-dynamic";

const REGISTRY_ROOT = path.join(process.cwd(), "registry");

async function inlineFiles(item: NonNullable<ReturnType<typeof getRegistryItem>>) {
  return Promise.all(
    item.files.map(async (file) => ({
      path: file.path,
      target: file.target,
      type: file.type,
      content: await readFile(
        path.join(REGISTRY_ROOT, file.path.replace(/^registry[\\/]/, "")),
        "utf8",
      ),
    })),
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name: raw } = await params;
  const name = raw.replace(/\.json$/, "");

  if (name === "registry") {
    return Response.json({
      name: "uiora",
      homepage: "https://uiora.dev",
      items: registry.map((item) => ({
        name: item.name,
        type: item.type,
        title: item.title,
        description: item.description,
        dependencies: item.dependencies,
        registryDependencies: item.registryDependencies,
        files: item.files.map((file) => ({ path: file.path, target: file.target, type: file.type })),
      })),
    });
  }

  const item = getRegistryItem(name);
  if (!item) {
    return Response.json({ error: `Unknown item: ${name}` }, { status: 404 });
  }

  return Response.json({
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies ?? [],
    registryDependencies: item.registryDependencies ?? [],
    files: await inlineFiles(item),
  });
}
