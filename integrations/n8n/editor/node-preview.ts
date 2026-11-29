import AppModals from "@/app/components/app/AppModals.vue";
import { WorkflowDocumentStoreKey, WorkflowIdKey } from "@/app/constants/injectionKeys";
import { registerEagerModals } from "@/app/modals.manifest";
import { GlobalComponentsPlugin } from "@/app/plugins/components";
import { GlobalDirectivesPlugin } from "@/app/plugins/directives";
import { TelemetryPlugin } from "@/app/plugins/telemetry";
import { useNodeTypesStore } from "@/app/stores/nodeTypes.store";
import { createWorkflowDocumentId, useWorkflowDocumentStore } from "@/app/stores/workflowDocument.store";
import { useNDVStore } from "@/features/ndv/shared/ndv.store";
import NodeDetailsView from "@/features/ndv/shared/views/NodeDetailsView.vue";
import NodeCreator from "@/features/shared/nodeCreator/components/NodeCreator.vue";
import "@/main.scss";
import { IconBodyLoaderKey } from "@n8n/design-system";
import "@n8n/design-system/css/index.scss";
import { loadLucideIconBody } from "@n8n/design-system/icons/lucide";
import { i18nInstance } from "@n8n/i18n";
import { NodeHelpers } from "n8n-workflow";
import { createPinia, setActivePinia } from "pinia";
import { computed, createRenderer, h, nodeOps, patchProp, provide, ref, shallowRef } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import "./kronterm-native.css";

export async function mountNodePreview(element: HTMLElement, descriptions: any[]) {
    const host = (window as any).__KRONTERM_WORKFLOW_HOST__;
    const root = element.getRootNode() as ShadowRoot;
    const pinia = createPinia();
    setActivePinia(pinia);
    registerEagerModals();
    const types = useNodeTypesStore(pinia);
    types.setNodeTypes(descriptions);
    const documentId = createWorkflowDocumentId("node-preview");
    const document = useWorkflowDocumentStore(documentId);
    document.hydrate({
        id: "node-preview",
        name: "Node preview",
        nodes: [],
        connections: {},
        active: false,
        isArchived: false,
        settings: { executionOrder: "v1" },
        versionId: "preview",
        activeVersionId: null,
        createdAt: "",
        updatedAt: "",
        pinData: {},
        meta: {},
        checksum: "",
    } as any);
    const ndv = useNDVStore(documentId, pinia);
    host.appearance = ref("dark");
    const catalogOpen = ref(false);
    host.pickerTarget = ref(host.previewPickerTarget);
    const openNode = (name: string, version?: number) => {
        const type = types.getNodeType(name, version);
        if (!type) return;
        const node = {
            id: crypto.randomUUID(),
            name: type.displayName,
            type: type.name,
            typeVersion: version ?? (Array.isArray(type.version) ? Math.max(...type.version) : type.version),
            position: [0, 0],
            parameters: NodeHelpers.getNodeParameters(type.properties, {}, true, false) ?? {},
        };
        ndv.unsetActiveNodeName();
        document.setNodes([node] as any);
        document.setAllNodeMetadata({ [node.name]: { pristine: true } });
        ndv.setActiveNodeName(node.name, "other");
        catalogOpen.value = false;
        host.onPreviewNode?.(type.displayName);
    };
    host.openPreviewNode = openNode;
    host.openPreviewCatalog = () => {
        catalogOpen.value = !catalogOpen.value;
    };
    const app = createRenderer({
        ...nodeOps,
        patchProp,
        querySelector: (selector: string) => root.querySelector(selector) ?? element,
    }).createApp({
        setup() {
            provide(WorkflowDocumentStoreKey, shallowRef(document));
            provide(
                WorkflowIdKey,
                computed(() => "node-preview")
            );
            provide("kronterm:surface-role", "workflow");
            return () => [
                h(NodeDetailsView),
                h(NodeCreator, {
                    active: catalogOpen.value,
                    onNodeTypeSelected: (nodes: any[]) => {
                        const node = nodes[0];
                        openNode(node.nodeTypeName, node.version);
                    },
                    onCloseNodeCreator: () => {
                        catalogOpen.value = false;
                    },
                }),
                h("div", { id: "app-modals", class: "kronterm-native-modal-root" }, [h(AppModals)]),
            ];
        },
    });
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: "/:pathMatch(.*)*", component: { render: () => null }, name: "Workflow" }],
    });
    app.use(pinia);
    app.use(router);
    app.use(i18nInstance);
    app.use(TelemetryPlugin);
    app.use(GlobalComponentsPlugin);
    app.use(GlobalDirectivesPlugin);
    app.provide(IconBodyLoaderKey, loadLucideIconBody);
    await router.push("/workflow/node-preview");
    app.mount(element);
    openNode("n8n-nodes-base.webhook");
    return () => app.unmount();
}
