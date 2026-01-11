import { _decorator, Node, Prefab, ScrollView, UITransform, Vec2, v3, Vec3, instantiate, log, Size, __private, Rect, view, isValid, warn, error, Enum } from 'cc';

const { ccclass, property, disallowMultiple } = _decorator;

/**
 * 虚拟列表的布局类型
 */
export enum LayoutType {
    /** 垂直排布 */
    VERTICAL,
    /** 水平排布 */
    HORIZONTAL,
    /** 网格排布 */
    GRID,
}

/**
 * 列表项的刷新事件回调
 * @param node item 节点
 * @param data item 数据
 * @param index item 的数据索引
 */
export type ItemRenderCallback = (node: Node, data: any, index: number) => void;

/**
 * 获取列表项尺寸的事件回调
 * @param data item 数据
 * @returns 列表项的尺寸（垂直布局返回高度，水平布局返回宽度）
 */
export type ItemSizeCallback = (data: any) => number;

/**
 * 获取列表项 Prefab 类型的事件回调
 * @param data item 数据
 * @returns 对应 `itemPrefabs` 数组中的索引
 */
export type ItemTypeCallback = (data: any) => number;


/**
 * @class SuperScrollView
 * @author Gemini
 * @version 2.5
 * @brief 一个功能强大的多功能虚拟列表组件，支持垂直、水平、网格布局，同时支持 item 尺寸可变和多种 item 类型。
 *
 * ################################# USAGE GUIDE #################################
 *
 * ## 1. 组件设置 (在 Cocos Creator 编辑器中)
 *
 *    1. 将此脚本 (`SuperScrollView.ts`) 添加到一个节点上。此节点将作为 ScrollView 的根节点。
 *    2. **Item Prefabs**:
 *       - 拖拽你希望在列表中显示的 Prefab(s) 到 `itemPrefabs` 数组属性中。
 *       - 如果你的列表只有一种样式的 item，则只添加一个 Prefab。
 *       - 如果有多种样式（例如聊天中的"我发送的"和"对方发送的"），请按顺序添加多个 Prefabs。
 *    3. **Layout Type**:
 *       - `VERTICAL`: 垂直滚动列表。
 *       - `HORIZONTAL`: 水平滚动列表。
 *       - `GRID`: 网格布局。
 *    4. **Spacing & Padding**:
 *       - `spacing`: 设置 item 之间的间距。
 *       - `paddingTop/Bottom/Left/Right`: 设置内容区域与视窗边框的内边距。
 *    5. **Grid Count**:
 *       - 当 `LayoutType` 为 `GRID` 时生效。
 *       - 如果是垂直滚动，表示列数；如果是水平滚动，表示行数。
 *    6. **Default Item Size**:
 *       - 对于**固定尺寸**的 item，这个值是必须的，代表 item 的高度（垂直）或宽度（水平）。
 *       - 对于**可变尺寸**的 item，这个值仅作为性能优化的一个预估值，可以不精确。
 *
 * ## 2. Prefab 设置
 *
 *    1. Prefab 的根节点必须挂载 `UITransform` 组件。
 *    2. 建议为 Prefab 创建一个自定义脚本（例如 `MyItemScript.ts`），用于接收数据并更新自身的显示。
 *
 * ## 3. 核心代码实现 (在你的业务逻辑脚本中)
 *
 *    ```typescript
 *    import { _decorator, Component, Node, Label, Prefab } from 'cc';
 *    import { SuperScrollView } from './SuperScrollView'; // 确保路径正确
 *
 *    const { ccclass, property } = _decorator;
 *
 *    // 假设你的 item 数据结构
 *    interface MessageData {
 *        type: 'sent' | 'received' | 'image'; // 用于区分不同的 item 类型
 *        text?: string;
 *        imageHeight?: number;
 *        // ... 其他数据
 *    }
 *
 *    @ccclass('MyScene')
 *    export class MyScene extends Component {
 *
 *        @property(SuperScrollView)
 *        private scrollView: SuperScrollView = null;
 *
 *        protected start() {
 *            // 1. 设置渲染回调 (必须)
 *            this.scrollView.itemRender = this.onItemRender.bind(this);
 *
 *            // 2. 如果 item 尺寸可变，设置尺寸计算回调 (必须)
 *            this.scrollView.itemSize = this.onItemSize.bind(this);
 *
 *            // 3. 如果有多种 Prefab，设置类型选择回调 (必须)
 *            this.scrollView.itemType = this.onItemType.bind(this);
 *
 *            // 4. 准备数据
 *            const myLargeDataArray: MessageData[] = this.generateData(1000);
 *
 *            // 5. 设置数据给 ScrollView
 *            this.scrollView.setData(myLargeDataArray);
 *        }
 *
 *        // 渲染回调：更新 item 的显示内容
 *        private onItemRender(itemNode: Node, data: MessageData, index: number): void {
 *            // 这里可以根据你的 Prefab 脚本来更新内容
 *            // const itemScript = itemNode.getComponent(MyItemScript);
 *            // itemScript.updateContent(data);
 *
 *            // 或者直接操作节点
 *            const label = itemNode.getChildByName('Text').getComponent(Label);
 *            label.string = data.text || '';
 *        }
 *
 *        // 尺寸回调：根据数据返回 item 的高度或宽度
 *        private onItemSize(data: MessageData): number {
 *            if (data.type === 'image') {
 *                return data.imageHeight || 200; // 图片类型返回图片高度
 *            }
 *            // 根据文本长度动态计算高度
 *            const charCount = data.text ? data.text.length : 0;
 *            const baseHeight = 50;
 *            const extraHeight = Math.ceil(charCount / 20) * 30; // 每20个字增加30高度
 *            return baseHeight + extraHeight;
 *        }
 *
 *        // 类型回调：根据数据返回 Prefab 在 itemPrefabs 数组中的索引
 *        private onItemType(data: MessageData): number {
 *            if (data.type === 'sent') {
 *                return 0; // 假设第1个Prefab是'发送'样式
 *            } else if (data.type === 'received') {
 *                return 1; // 假设第2个Prefab是'接收'样式
 *            } else if (data.type === 'image') {
 *                return 2; // 假设第3个Prefab是'图片'样式
 *            }
 *            return 0;
 *        }
 *
 *        private generateData(count: number): MessageData[] {
 *             // ... 生成你的模拟数据
 *        }
 *    }
 *    ```
 * ## 4. API 使用
 *    - `setData(data)`: 初始化/重置数据。
 *    - `insert(items, index)`: 在指定位置插入数据。
 *    - `remove(index, count)`: 移除数据。
 *    - `updateItem(index, data)`: 更新单个 item 的数据并刷新。
 *    - `scrollToIndex(index, timeS)`: 平滑滚动到指定项。
 *    - `scrollToTop(timeS)`: 平滑滚动到列表顶部。
 *    - `scrollToBottom(timeS)`: 平滑滚动到列表底部。
 *    - `append(items, smooth)`: 在列表末尾追加数据，并选择是否平滑滚动到底部。
 *    - `prepend(items, maintainPosition)`: 在列表头部插入数据，并选择是否保持当前阅读位置。
 *    - `clear()`: 清空列表。
 *    - `refresh()`: 强制刷新列表视图（例如当外部原因导致item尺寸变化时）。
 *
 * ###############################################################################
 */
@ccclass('SuperScrollView')
@disallowMultiple
export class SuperScrollView extends ScrollView {

    // #region Properties
    @property({
        type: [Prefab],
        tooltip: '列表项的 Prefab 数组，用于支持多种不同的 item'
    })
    public itemPrefabs: Prefab[] = [];

    @property({
        type: Enum(LayoutType),
        tooltip: '布局类型：垂直、水平或网格'
    })
    public layoutType: LayoutType = LayoutType.VERTICAL;

    @property({
        tooltip: 'item 之间的间距'
    })
    public spacing: number = 0;

    @property({
        tooltip: '列表视窗的顶部内边距'
    })
    public paddingTop: number = 0;
    @property({
        tooltip: '列表视窗的底部内边距'
    })
    public paddingBottom: number = 0;
    @property({
        tooltip: '列表视窗的左侧内边距'
    })
    public paddingLeft: number = 0;
    @property({
        tooltip: '列表视窗的右侧内边距'
    })
    public paddingRight: number = 0;

    @property({
        visible: function (this: SuperScrollView) { return this.layoutType === LayoutType.GRID; },
        tooltip: '网格布局中的列数（垂直滚动）或行数（水平滚动）'
    })
    public gridCount: number = 2;

    @property({
        tooltip: '默认或预估的 item 尺寸（高度/宽度）。对于固定尺寸的列表，这是必须的；对于可变尺寸的列表，这是一个用于优化的预估值。'
    })
    public defaultItemSize: number = 100;
    // #endregion

    // #region Public Callbacks
    /** 列表项渲染回调 */
    public itemRender: ItemRenderCallback;
    /** 获取列表项尺寸的回调（可变尺寸模式必需） */
    public itemSize: ItemSizeCallback;
    /** 获取列表项类型的回调（多种Prefab模式必需） */
    public itemType: ItemTypeCallback;
    // #endregion

    // #region Private State
    private _dataSource: any[] = [];
    private _nodePool: Node[][] = [];
    private _activeItems: Map<number, Node> = new Map();
    private _sizeCache: Map<number, number> = new Map();
    private _positionCache: number[] = [];
    private _isVariableSize: boolean = false;
    private _isMultiType: boolean = false;
    private _totalContentSize: number = 0;
    private _lastScrollOffset: number = -1;
    private _viewSize: number = 0;
    // #endregion

    // #region Lifecycle
    protected onLoad(): void {
        if (!this.content) {
            warn('SuperScrollView: content node is not assigned.');
            return;
        }
        this.content.removeAllChildren();
    }

    public start(): void {
        this.node.on('scrolling', this._onScrolling, this);
    }

    protected onDestroy(): void {
        this.node.off('scrolling', this._onScrolling, this);
        this.clear();
    }
    // #endregion

    // #region Public API

    /**
     * 设置并显示列表数据
     * @param data 数据源数组
     */
    public setData(data: any[]): void {
        this.stopAutoScroll();
        this._dataSource = data || [];
        this._isVariableSize = !!this.itemSize;
        this._isMultiType = !!this.itemType && this.itemPrefabs.length > 1;

        this._updateViewInfo();
        this._resetState();
        this._calculateAllItemPositions();
        this._updateContentSize();

        if (this._dataSource.length > 0) {
            this._onScrolling();
        }
    }

    /**
     * 插入一个或多个 item
     * @param items 要插入的数据
     * @param index 插入位置的索引
     */
    public insert(items: any[], index: number): void {
        if (index < 0 || index > this._dataSource.length) {
            error(`SuperScrollView: Invalid insert index: ${index}`);
            return;
        }
        if (!items || items.length === 0) return;

        // 插入操作会使所有后续的索引失效，必须重置缓存
        this._activeItems.forEach((node, index) => this._recycleNode(node, this._getItemType(index))); // 回收节点
        this._activeItems.clear();
        this._sizeCache.clear();
        
        this._dataSource.splice(index, 0, ...items);

        // 重新计算并刷新视图
        this._calculateAllItemPositions();
        this._updateContentSize();
        this._lastScrollOffset = -1; // 强制刷新
        this._onScrolling();
    }

    /**
     * 在列表头部插入一个或多个 item，并选择是否保持当前视窗位置。
     * @param items 要插入的数据
     * @param maintainPosition (可选) `true` - 插入后尽量保持原内容位置不变, `false` - 不处理滚动，视图会跳动。默认为 `true`。
     */
    public prepend(items: any[], maintainPosition: boolean = true): void {
        if (!items || !items.length) return;

        let insertedHeight = 0;
        // 仅在线性布局和需要保持位置时，才计算插入高度
        if (maintainPosition && this.layoutType !== LayoutType.GRID) {
            for (const item of items) {
                // 注意: 这里我们无法利用到sizeCache，因为新item还没有索引
                const size = this._isVariableSize ? this.itemSize(item) : this.defaultItemSize;
                insertedHeight += size + this.spacing;
            }
            if (items.length > 0) insertedHeight -= this.spacing;
        }
        
        const oldOffset = this.getScrollOffset(); // this is a Vec2

        // 在修改数据源前，先回收当前所有激活的节点
        this._activeItems.forEach((node, idx) => this._recycleNode(node, this._getItemType(idx)));
        this._activeItems.clear();
        this._sizeCache.clear();
        
        // 插入数据
        this._dataSource.unshift(...items);

        this._calculateAllItemPositions();
        this._updateContentSize();

        // 调整滚动位置
        if (maintainPosition && insertedHeight > 0) {
            if (this.layoutType === LayoutType.HORIZONTAL) {
                this.scrollToOffset(new Vec2(oldOffset.x - insertedHeight, 0), 0);
            } else {
                this.scrollToOffset(new Vec2(0, oldOffset.y + insertedHeight), 0);
            }
        } else {
            this._lastScrollOffset = -1; // 强制刷新
            this._onScrolling();
        }
    }

    /**
     * 在列表末尾追加一个或多个 item，并选择是否滚动到底部。
     * @param items 要追加的数据
     * @param smooth (可选) `true` - 平滑滚动到底部, `false` - 不滚动。默认为 `true`。
     */
    public append(items: any[], smooth: boolean = true): void {
        if (!items || !items.length) return;

        // 在数据源末尾追加
        this._dataSource.push(...items);
    
        // 由于是追加，现有的缓存依然有效，所以这里相对高效，只需增量计算
        this._calculateAllItemPositions();
        this._updateContentSize();

        // 滚动到底部或刷新
        if (smooth) {
            this.scrollToBottom(0.2); 
        } else {
            this._onScrolling();
        }
    }

    /**
     * 移除指定位置的 item
     * @param index 要移除的 item 索引
     * @param count 移除数量，默认为1
     */
    public remove(index: number, count: number = 1): void {
        if (index < 0 || index >= this._dataSource.length) {
            error(`SuperScrollView: Invalid remove index: ${index}`);
            return;
        }
        if (count <= 0) return;

        // 移除操作会使所有后续的索引失效，必须重置缓存
        this._activeItems.forEach((node, index) => this._recycleNode(node, this._getItemType(index))); // 回收节点
        this._activeItems.clear();
        this._sizeCache.clear();
        
        this._dataSource.splice(index, count);

        // 重新计算并刷新视图
        this._calculateAllItemPositions();
        this._updateContentSize();
        this._lastScrollOffset = -1; // 强制刷新
        this._onScrolling();
    }

    /**
     * 更新指定 item 的数据并刷新其视图
     * @param index 要更新的 item 索引
     * @param data 新的数据
     */
    public updateItem(index: number, data: any): void {
        if (index < 0 || index >= this._dataSource.length) return;

        this._dataSource[index] = data;

        let sizeChanged = false;
        if (this._isVariableSize) {
            const oldSize = this._sizeCache.get(index);
            this._sizeCache.delete(index); // 清除缓存，强制重新计算
            const newSize = this._getItemSize(index);
            if (oldSize !== newSize) {
                sizeChanged = true;
            }
        }
        
        // 如果尺寸变化，需要重新计算所有位置
        if (sizeChanged) {
            this._calculateAllItemPositions();
            this._updateContentSize();
        }

        // 仅刷新可见的item
        const node = this._activeItems.get(index);
        if (node) {
            this._renderItem(node, index);
            if(sizeChanged) this._setItemPosition(node, index);
        }

        if (sizeChanged) {
             // 重新排列所有激活的item
            this._activeItems.forEach((node, idx) => this._setItemPosition(node, idx));
        }
    }

    /**
     * 滚动到指定索引的位置
     * @param index 目标索引
     * @param timeS 滚动时间（秒），0表示立即跳转
     */
    public scrollToIndex(index: number, timeS: number = 0): void {
        if (index < 0 || index >= this._dataSource.length) return;

        const pos = this._getScrollOffsetByIndex(index);
        
        if (this.layoutType === LayoutType.HORIZONTAL) {
            this.scrollToOffset(new Vec2(pos, 0), timeS);
        } else {
            this.scrollToOffset(new Vec2(0, pos), timeS);
        }
    }

    /** 滚动到列表顶部 */
    public scrollToTop(timeS: number = 0): void {
        super.scrollToTop(timeS);
        // 对于瞬时滚动，super.scrollToTop可能不会触发scrolling事件，导致视图不刷新
        // 因此在这里手动触发一次，以确保视图保持同步。
        if (timeS === 0) {
            this._onScrolling();
        }
    }
    
    /** 滚动到列表底部 */
    public scrollToBottom(timeS: number = 0): void {
        super.scrollToBottom(timeS);
        // 对于瞬时滚动，super.scrollToBottom可能不会触发scrolling事件，导致视图不刷新
        // 因此在这里手动触发一次，以确保视图保持同步。
        if (timeS === 0) {
            this._onScrolling();
        }
    }

    /**
     * 清空所有数据和节点
     */
    public clear(): void {
        this._dataSource = [];
        this._activeItems.forEach(node => this._recycleNode(node, this._getItemType(0)));
        this._activeItems.clear();
        this._nodePool.forEach(pool => pool.forEach(node => node.destroy()));
        this._nodePool = [];
        this.content.removeAllChildren();
        this._resetState();
        this._updateContentSize();
    }

    /**
     * 强制刷新整个列表。
     * 当外部原因导致 item 尺寸发生变化（例如全局字号改变），但数据源本身没有变化时，可以调用此方法。
     * 注意：这是一个高消耗操作，请仅在必要时使用。
     */
    public refresh(): void {
        if (!this._dataSource) return;
        
        // 回收所有可见节点
        this._activeItems.forEach((node, idx) => this._recycleNode(node, this._getItemType(idx)));
        this._activeItems.clear();

        // 清空尺寸缓存，因为尺寸可能已全部改变
        this._sizeCache.clear();
        
        // 重新计算所有位置和总尺寸
        this._calculateAllItemPositions();
        this._updateContentSize();

        // 强制重新执行一次滚动检查，这会根据新计算出的位置信息，刷新所有可见的 item
        // 为了确保能触发更新，我们重置一下 _lastScrollOffset
        this._lastScrollOffset = -1;
        this._onScrolling();
    }

    // #endregion

    // #region Private Methods

    private _updateViewInfo() {
        this._viewSize = this.layoutType === LayoutType.HORIZONTAL ? this.node.getComponent(UITransform).width : this.node.getComponent(UITransform).height;
    }

    private _resetState(): void {
        this._activeItems.forEach(node => this._recycleNode(node, this._getItemType(0)));
        this._activeItems.clear();
        this._sizeCache.clear();
        this._positionCache = [];
        this._totalContentSize = 0;
        this._lastScrollOffset = -1;
    }

    private _getScrollOffset(): number {
        const offset = this.getScrollOffset();
        return this.layoutType === LayoutType.HORIZONTAL ? -offset.x : offset.y;
    }

    private _getScrollOffsetByIndex(index: number): number {
        if (this.layoutType === LayoutType.GRID) {
            const line = Math.floor(index / this.gridCount);
            return this._positionCache[line];
        }
        return this._positionCache[index];
    }
    
    private _calculateAllItemPositions(): void {
        this._positionCache = [];
        if (this._dataSource.length === 0) {
            this._totalContentSize = 0;
            return;
        }

        let currentPos = 0;
        if (this.layoutType === LayoutType.GRID) {
            let lineCount = Math.ceil(this._dataSource.length / this.gridCount);
            for (let i = 0; i < lineCount; i++) {
                this._positionCache.push(currentPos);
                // 在网格布局中，同一行/列的所有item尺寸以最大的为准
                let maxLineSize = 0;
                for (let j = 0; j < this.gridCount; j++) {
                    const index = i * this.gridCount + j;
                    if (index < this._dataSource.length) {
                        const itemSize = this._getItemSize(index);
                        if(itemSize > maxLineSize) maxLineSize = itemSize;
                    }
                }
                currentPos += maxLineSize + this.spacing;
            }
            this._totalContentSize = currentPos - this.spacing;
        } else {
            for (let i = 0; i < this._dataSource.length; i++) {
                this._positionCache.push(currentPos);
                currentPos += this._getItemSize(i) + this.spacing;
            }
            this._totalContentSize = currentPos - this.spacing;
        }
    }

    private _updateContentSize(): void {
        let totalPadding = 0;
        if (this.layoutType === LayoutType.HORIZONTAL) {
            totalPadding = this.paddingLeft + this.paddingRight;
            this.content.getComponent(UITransform).width = this._totalContentSize + totalPadding;
        } else {
            totalPadding = this.paddingTop + this.paddingBottom;
            this.content.getComponent(UITransform).height = this._totalContentSize + totalPadding;
        }
    }

    private _onScrolling(): void {
        const offset = this._getScrollOffset();
        if (Math.abs(offset - this._lastScrollOffset) < 1 && this._activeItems.size > 0) {
            return;
        }
        this._lastScrollOffset = offset;

        const first = this._findFirstVisibleIndex(offset);
        const last = this._findLastVisibleIndex(offset, first);

        // 回收屏幕外的
        this._activeItems.forEach((node, index) => {
            if (index < first || index > last) {
                this._recycleNode(node, this._getItemType(index));
                this._activeItems.delete(index);
            }
        });

        // 创建/更新屏幕内的
        for (let i = first; i <= last; i++) {
            if (i >= this._dataSource.length) continue;
            if (!this._activeItems.has(i)) {
                const node = this._createNode(i);
                this._setItemPosition(node, i);
                this._renderItem(node, i);
                this._activeItems.set(i, node);
            }
        }
    }

    private _findFirstVisibleIndex(offset: number): number {
        // 二分查找优化
        let low = 0, high = this._positionCache.length - 1;
        if(this.layoutType === LayoutType.GRID) high = Math.ceil(this._dataSource.length / this.gridCount) - 1;
        let result = 0;

        while(low <= high) {
            const mid = Math.floor((low + high) / 2);
            const pos = this._positionCache[mid];
            if(pos >= offset) {
                result = mid;
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }
        if (this.layoutType === LayoutType.GRID) result *= this.gridCount;
        
        // 往前多渲染几个作为缓冲区，并使用 Math.max 确保索引不会小于0
        const buffer = this.layoutType === LayoutType.GRID ? this.gridCount * 2 : 2;
        return Math.max(0, result - buffer);
    }

    private _findLastVisibleIndex(offset: number, first: number): number {
        const viewEndPos = offset + this._viewSize;
        let i = first;
        if(this.layoutType === LayoutType.GRID){
            i = Math.floor(first / this.gridCount);
        }

        while (i < this._positionCache.length) {
            if (this._positionCache[i] > viewEndPos) {
                 let lastIndex = 0;
                 if (this.layoutType === LayoutType.GRID) {
                     lastIndex = (i + 2) * this.gridCount - 1;
                 } else {
                     lastIndex = i + 2;
                 }
                 return Math.min(lastIndex, this._dataSource.length - 1);
            }
            i++;
        }
        return this._dataSource.length - 1;
    }


    private _getItemSize(index: number): number {
        if (this._sizeCache.has(index)) {
            return this._sizeCache.get(index);
        }
        const data = this._dataSource[index];
        if (!data) {
            warn(`SuperScrollView: No data found for index ${index}. Using default size.`);
            return this.defaultItemSize;
        }
        const size = this._isVariableSize ? this.itemSize(data) : this.defaultItemSize;
        this._sizeCache.set(index, size);
        return size;
    }

    private _getItemType(index: number): number {
        const data = this._dataSource[index];
        if (!data) {
            warn(`SuperScrollView: No data found for index ${index}. Returning type 0.`);
            return 0;
        }
        return this._isMultiType ? this.itemType(data) : 0;
    }

    private _createNode(index: number): Node {
        const type = this._getItemType(index);
        if (!this._nodePool[type]) {
            this._nodePool[type] = [];
        }
        let node = this._nodePool[type].pop();
        if (!node) {
            const prefab = this.itemPrefabs[type];
            if (!prefab) {
                error(`SuperScrollView: Prefab for type ${type} is not defined.`);
                return null;
            }
            node = instantiate(prefab);
        }
        if (!isValid(node.parent)) {
             this.content.addChild(node);
        }
        node.active = true;
        return node;
    }

    private _recycleNode(node: Node, type: number): void {
        if (!node || !isValid(node)) return;
        node.active = false;
        if (!this._nodePool[type]) {
            this._nodePool[type] = [];
        }
        this._nodePool[type].push(node);
    }
    
    private _renderItem(node: Node, index: number): void {
        if (this.itemRender) {
            this.itemRender(node, this._dataSource[index], index);
        }
    }

    private _setItemPosition(node: Node, index: number): void {
        const uiTransform = node.getComponent(UITransform);
        if(!uiTransform) {
            warn("Item node must have a UITransform component.");
            return;
        }
        if (this.layoutType === LayoutType.GRID) {
            const line = Math.floor(index / this.gridCount);
            const col = index % this.gridCount;
            const pos = this._positionCache[line];
            
            if (this.vertical) { // 垂直滚动网格
                const totalWidth = this.content.getComponent(UITransform).width - this.paddingLeft - this.paddingRight;
                const itemWidth = (totalWidth - (this.gridCount - 1) * this.spacing) / this.gridCount;
                uiTransform.width = itemWidth;

                const x = this.paddingLeft + col * (itemWidth + this.spacing) + itemWidth * uiTransform.anchorX;
                const y = -(this.paddingTop + pos + this._getItemSize(index) * (1 - uiTransform.anchorY));
                node.setPosition(x, y);

            } else { // 水平滚动网格
                const totalHeight = this.content.getComponent(UITransform).height - this.paddingTop - this.paddingBottom;
                const itemHeight = (totalHeight - (this.gridCount - 1) * this.spacing) / this.gridCount;
                uiTransform.height = itemHeight;

                const x = this.paddingLeft + pos + this._getItemSize(index) * uiTransform.anchorX;
                const y = -(this.paddingTop + col * (itemHeight + this.spacing) + itemHeight * (1 - uiTransform.anchorY));
                node.setPosition(x, y);
            }
        } else {
             const pos = this._positionCache[index];
            if (this.layoutType === LayoutType.HORIZONTAL) {
                 const x = this.paddingLeft + pos + this._getItemSize(index) * uiTransform.anchorX;
                 const y = 0; // 可根据需求调整对齐
                 node.setPosition(x, y);
            } else {
                const x = 0; // 可根据需求调整对齐
                const y = -(this.paddingTop + pos + this._getItemSize(index) * (1- uiTransform.anchorY));
                node.setPosition(x, y);
            }
        }
    }
    // #endregion
}
