import { RpcApi } from "@/app/store/wshclientapi";
import { TabRpcClient } from "@/app/store/wshrpcutil";
import { workbenchSectionInfo, type WorkbenchOpenRequest } from "@/app/view/workbench/workbench-sections";
import { createBlock, refocusNode, WOS } from "@/store/global";

export async function openWorkflowManagementWidget(request: WorkbenchOpenRequest, tabId: string, workspaceId?: string) {
    const scope = workspaceId || tabId;
    const tab = WOS.getObjectValue<Tab>(`tab:${tabId}`);
    const existing = tab?.blockids?.find((id) => {
        const block = WOS.getObjectValue<Block>(`block:${id}`);
        return (
            block?.meta?.view === "workbench" &&
            block.meta["workbench:section"] === request.section &&
            block.meta["workbench:scope"] === scope
        );
    });
    const meta = {
        view: "workbench",
        "workbench:section": request.section,
        "workbench:scope": scope,
        "workbench:record": request.recordId ?? null,
        "frame:title": workbenchSectionInfo(request.section).title,
    };
    if (existing) {
        await RpcApi.SetMetaCommand(TabRpcClient, { oref: `block:${existing}`, meta });
        refocusNode(existing);
        return existing;
    }
    return createBlock({ meta });
}
