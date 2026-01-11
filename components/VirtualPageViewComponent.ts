import { _decorator, Component, instantiate, PageView, Prefab, Node, Color, Sprite } from "cc";
const { ccclass, property } = _decorator;

// 翻页方向常量
export const PAGE_HORIZONTAL = 0;
export const PAGE_VERTICAL = 1;

@ccclass('VirtualPageViewComponent')
export class VirtualPageViewComponent extends Component {
    /**
     * 页面视图组件（PageView）
     * 用于承载所有页面节点，实现翻页功能。
     */
    @property({ type: PageView, tooltip: '页面视图' })
    public pageView: PageView = null;

    /**
     * 页面项目预制体（每个页面内的子项）
     * 用于实例化每页内的内容节点。
     */
    @property({ type: Prefab, tooltip: '页面项目预制体' })
    public pageItemPrefab: Prefab = null;

    /**
     * 页面预制体（每一页的根节点结构）
     * 用于实例化每一页的容器节点。
     */
    @property({ type: Prefab, tooltip: '页面预制体' })
    public pagePrefab: Prefab = null;

    /**
     * 每页最大项目数
     * 控制每一页最多显示多少个 item。
     */
    @property({ tooltip: '每页最大项目数' })
    public maxPageItemCount: number = 12;

    /**
     * 数据源列表
     * 存储所有需要分页显示的数据。
     */
    private _dataList: any[] = [];
    /**
     * 实际页面数量（不含循环用的头尾副本）
     */
    private _pageCount: number = 0;
    /**
     * 是否已注册翻页事件
     */
    private _inited: boolean = false;

    /**
     * item 渲染回调
     * 用于外部自定义每个 item 的显示内容。
     * (item: Node, data: any, pageIndex: number, itemIndex: number) => void
     */
    public onItemRender: (item: Node, data: any, pageIndex: number, itemIndex: number) => void;

    /**
     * 页面变更回调
     * (pageIndex: number, pageCount: number) => void, pageIndex is 1-based.
     */
    public onPageChanged: (pageIndex: number, pageCount: number) => void;

    // 颜色数组，循环使用
    private _colorList: Color[] = [
      /*   new Color(255, 100, 100, 255), // 红
        new Color(100, 255, 100, 255), // 绿
        new Color(100, 100, 255, 255), // 蓝
        new Color(255, 255, 100, 255), // 黄
        new Color(255, 100, 255, 255), // 紫
        new Color(100, 255, 255, 255), // 青
        new Color(200, 200, 200, 255), // 灰
        new Color(150, 100, 200, 255), // 淡紫  */
    ];

    /**
     * 生命周期：onLoad
     * 此处不做初始化，等待 setDataList 调用。
     */
    onLoad() {
        // nothing, wait for setDataList
    }

    /**
     * 设置数据列表并刷新页面
     * @param dataList 数据列表
     */
    public setDataList(dataList: any[]) {
        this._dataList = dataList;
        this._refreshPages();
        this._registerPageTurning();
    }

    /**
     * 刷新所有页面（根据数据和分页规则生成页面和 item）
     */
    private _refreshPages() {
        if (!this.pageView || !this.pagePrefab || !this.pageItemPrefab) {
            console.error('PageView、pagePrefab 或 pageItemPrefab 未赋值！');
            return;
        }
        this.pageView.removeAllPages();
        this._pageCount = Math.ceil(this._dataList.length / this.maxPageItemCount);

        // 生成真实页面
        const realPages: Node[] = this._createRealPages();

        // 添加循环副本和真实页到 PageView
        if (this._pageCount > 1) {
            const firstClone = this._clonePage(realPages[0], 'page_clone_first');
            const lastClone = this._clonePage(realPages[this._pageCount - 1], 'page_clone_last');
            this.pageView.addPage(lastClone); // 0
            for (let p of realPages) this.pageView.addPage(p); // 1 ~ n
            this.pageView.addPage(firstClone); // n+1
            // 延迟一帧设置当前页，确保初始显示为第一页
            this.scheduleOnce(() => {
                this.pageView.scrollToPage(1, 0);
                this.pageView.setCurrentPageIndex(1);
                this._refreshPageItemsActive(1);
                if (this.onPageChanged) {
                    this.onPageChanged(1, this._pageCount);
                }
            }, 0);
        } else if (this._pageCount === 1) {
            realPages[0].name = 'page_real_0';
            this.pageView.addPage(realPages[0]);
            this.pageView.setCurrentPageIndex(0);
            this._refreshPageItemsActive(0);
            if (this.onPageChanged) {
                this.onPageChanged(1, this._pageCount);
            }
        } else {
            if (this.onPageChanged) {
                this.onPageChanged(0, this._pageCount);
            }
        }
    }

    /**
     * 创建所有真实页面节点
     */
    private _createRealPages(): Node[] {
        let dataIndex = 0;
        const realPages: Node[] = [];
        for (let i = 0; i < this._pageCount; i++) {
            const pageNode = instantiate(this.pagePrefab);
            pageNode.name = `page_real_${i}`;
            this._setPageColor(pageNode, i);
            for (let j = 0; j < this.maxPageItemCount; j++) {
                if (dataIndex >= this._dataList.length) break;
                const itemNode = instantiate(this.pageItemPrefab);
                if (this.onItemRender) {
                    this.onItemRender(itemNode, this._dataList[dataIndex], i, j);
                }
                pageNode.addChild(itemNode);
                dataIndex++;
            }
            realPages.push(pageNode);
        }
        return realPages;
    }

    /**
     * 克隆页面节点并设置名字
     */
    private _clonePage(page: Node, name: string): Node {
        const clone = instantiate(page);
        clone.name = name;
        return clone;
    }

    /**
     * 设置页面背景色
     */
    private _setPageColor(pageNode: Node, colorIndex: number) {
        const sprite = pageNode.getComponent(Sprite);
        if (sprite) {
            sprite.color = this._colorList[colorIndex % this._colorList.length];
        }
    }

    /**
     * 只显示指定索引页面的 item，其他页面 item 设为 inactive
     */
    private _refreshPageItemsActive(currentPageIndex: number) {
        const pages = this.pageView.getPages();
        for (let i = 0; i < pages.length; i++) {
            const page = pages[i];
            const isCurrent = (i === currentPageIndex);
            for (let child of page.children) {
                child.active = isCurrent;
            }
        }
    }

    /**
     * 注册 PageView 的翻页事件，实现无限循环翻页
     */
    private _registerPageTurning() {
        if (!this._inited) {
            this.pageView.node.on(PageView.EventType.PAGE_TURNING, this._onPageTurning, this);
            this._inited = true;
        }
    }

    /**
     * PageView 翻页事件回调，实现首尾无缝循环，并刷新 item active
     */
    private _onPageTurning() {
        if (this._pageCount <= 1) return;
        let newIndex = this.pageView.getCurrentPageIndex();
        // 0 是最后一页的副本，_pageCount+1 是第一页的副本
        if (newIndex === 0) {
            this.pageView.scrollToPage(this._pageCount, 0);
            this.pageView.setCurrentPageIndex(this._pageCount);
            newIndex = this._pageCount;
        } else if (newIndex === this._pageCount + 1) {
            this.pageView.scrollToPage(1, 0);
            this.pageView.setCurrentPageIndex(1);
            newIndex = 1;
        }
        this._refreshPageItemsActive(newIndex);
        if (this.onPageChanged) {
            this.onPageChanged(newIndex, this._pageCount);
        }
    }

    /**
     * 主动刷新某个 item 的内容
     * @param itemNode 目标 item 节点
     * @param data 新数据
     * @param pageIndex 所在页索引
     * @param itemIndex 页内索引
     */
    public itemRender(itemNode: Node, data: any, pageIndex: number, itemIndex: number) {
        if (this.onItemRender) {
            this.onItemRender(itemNode, data, pageIndex, itemIndex);
        }
    }

    /**
     * 刷新当前页的所有 item 内容
     */
    public refreshCurrentPageItems() {
        const currentIndex = this.pageView.getCurrentPageIndex();
        const pages = this.pageView.getPages();
        const page = pages[currentIndex];
        if (!page) return;
        // 计算数据起始索引（考虑循环副本）
        let realPageIndex = currentIndex;
        if (this._pageCount > 1) {
            if (currentIndex === 0) realPageIndex = this._pageCount - 1;
            else if (currentIndex === this._pageCount + 1) realPageIndex = 0;
            else realPageIndex = currentIndex - 1;
        }
        const startDataIndex = realPageIndex * this.maxPageItemCount;
        for (let j = 0; j < page.children.length; j++) {
            const item = page.children[j];
            const data = this._dataList[startDataIndex + j];
            item.active = !!data;
            this.itemRender(item, data, realPageIndex, j);
        }
    }

    /**
     * 获取真实页面数量
     */
    public getPageCount(): number {
        return this._pageCount;
    }

    /**
     * 获取当前逻辑页码（1-based）
     */
    public getLogicalPageIndex(): number {
        if (this._pageCount <= 1) {
            return this._pageCount > 0 ? 1 : 0;
        }
        const rawIndex = this.pageView.getCurrentPageIndex();
        if (rawIndex === 0) {
            return this._pageCount;
        }
        if (rawIndex === this._pageCount + 1) {
            return 1;
        }
        return rawIndex;
    }
}