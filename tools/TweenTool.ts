import { tween, Node, v3, Vec3, Tween, UIOpacity, Label, Color, Sprite, Quat, quat, TweenEasing, UITransform, view } from "cc";

/** 缓动工具类 */
export class TweenTool {
    private constructor() {}

    /** 经典弹窗动画 */
    public static animatePopup(options: {
        node: Node;
        show: boolean;
        duration?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const { node, show } = options;
            const duration = options?.duration ?? 0.2;

            if (!node) {
                console.warn('TweenTool.animatePopup: node is null');
                resolve(node);
                return;
            }

            Tween.stopAllByTarget(node);

            const midScale = v3(1.1, 1.1, 1.1);
            const endScale = show ? v3(1, 1, 1) : v3(0, 0, 0);

            const tw = tween(node);

            if (show) {
                node.setScale(v3(0, 0, 0));
                node.active = true;
                tw.to(duration * 0.6, { scale: midScale }, { easing: 'sineOut' })
                    .to(duration * 0.4, { scale: endScale }, { easing: 'sineIn' })
                    .call(() => resolve(node));
            } else {
                tw.to(duration * 0.5, { scale: midScale }, { easing: 'sineOut' })
                    .to(duration * 0.5, { scale: endScale }, { easing: 'sineIn' })
                    .call(() => resolve(node));
            }
            tw.start();
        });
    }

    /** 移动到指定位置 */
    public static moveTo(options: {
        node: Node;
        targetPos: Vec3;
        duration: number;
        startPos?: Vec3;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { targetPos, duration, startPos } = options;

            if (!targetNode) {
                console.warn('TweenTool.moveTo: node is null');
                resolve(targetNode);
                return;
            }

            if (startPos) {
                targetNode.setPosition(startPos);
            }

            tween(targetNode)
                .to(duration, { position: targetPos })
                .call(() => resolve(targetNode))
                .start();
        });
    }

    /** 淡入淡出动画 */
    public static fadeTo(options: {
        node: Node;
        fromOpacity?: number;
        toOpacity?: number;
        duration?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const {
                fromOpacity = 0,
                toOpacity = 255,
                duration = 0.3
            } = options;

            if (!targetNode) {
                console.warn('TweenTool.fade: node is null');
                resolve(targetNode);
                return;
            }

            const uiOpacity = targetNode.getComponent(UIOpacity);
            if (!uiOpacity) {
                console.warn('TweenTool.fade: node has no UIOpacity component');
                resolve(targetNode);
                return;
            }

            targetNode.active = true;
            uiOpacity.opacity = fromOpacity;

            tween(uiOpacity)
                .to(duration, { opacity: toOpacity })
                .call(() => resolve(targetNode))
                .start();
        });
    }

    /** 抖动动画 */
    public static shake(options: {
        node: Node;
        duration?: number;
        strength?: number;
        shakes?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { duration = 0.5, strength = 10, shakes = 5 } = options;

            if (!targetNode) {
                console.warn('TweenTool.shake: node is null');
                resolve(targetNode);
                return;
            }

            const originalPos = targetNode.position.clone();
            const shakeSequence = tween(targetNode)
                .repeat(shakes, tween()
                    .to(duration / shakes / 2, { position: v3(originalPos.x + strength, originalPos.y, originalPos.z) })
                    .to(duration / shakes / 2, { position: v3(originalPos.x - strength, originalPos.y, originalPos.z) }))
                .call(() => {
                    targetNode.position = originalPos;
                    resolve(targetNode);
                });
            shakeSequence.start();
        });
    }

    /** 脉冲呼吸动画 */
    public static pulse(options: {
        node: Node;
        duration?: number;
        scaleFactor?: number;
        onStart?: () => void;
        maxCycles?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { onStart, maxCycles = 0 } = options;
            const duration = options.duration || 1;
            const scaleFactor = options.scaleFactor || 1.2;

            Tween.stopAllByTarget(targetNode);
            const originalScale = targetNode.getScale();
            const targetScale = v3(originalScale.x * scaleFactor, originalScale.y * scaleFactor, originalScale.z);

            let currentCycle = 0;
            const tw = tween(targetNode)
                .repeat(maxCycles > 0 ? maxCycles : Infinity,
                    tween()
                        .to(duration / 2, { scale: targetScale }, { easing: 'sineOut' })
                        .to(duration / 2, { scale: originalScale }, { easing: 'sineIn' })
                        .call(() => {
                            currentCycle++;
                            if (maxCycles > 0 && currentCycle >= maxCycles) {
                                resolve(targetNode);
                            }
                        })
                );

            if (onStart) {
                tw.call(onStart);
            }

            tw.start();
        });
    }

    /** 闪烁动画 */
    public static blink(options: {
        node: Node;
        duration?: number;
        times?: number;
        showOnInit?: boolean;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { duration = 0.5, times = 3, showOnInit = true } = options;

            if (!targetNode) {
                console.warn('TweenTool.blink: node is null');
                resolve(targetNode);
                return;
            }

            const uiOpacity = targetNode.getComponent(UIOpacity);
            if (!uiOpacity) {
                console.warn('TweenTool.blink: node has no UIOpacity component');
                resolve(targetNode);
                return;
            }

            const blink = () => {
                let count = 0;
                const interval = duration / (times * 2);
                const toggle = () => {
                    if (count >= times * 2) {
                        resolve(targetNode);
                        return;
                    }
                    uiOpacity.opacity = count % 2 === 0 ? 0 : 255;
                    count++;
                    setTimeout(toggle, interval * 1000);
                };
                toggle();
            };

            if (showOnInit) {
                uiOpacity.opacity = 255;
            }
            blink();
        });
    }

    /** 弹跳入场动画 */
    public static bounceIn(options: {
        node: Node;
        startOffsetY: number;
        duration?: number;
        bounces?: number;
        bounceDecay?: number;
        activateNode?: boolean;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { startOffsetY, duration = 0.5 } = options;

            if (!targetNode) {
                console.warn('TweenTool.bounceIn: node is null');
                resolve(targetNode);
                return;
            }

            const originalPos = targetNode.getPosition();
            const startPos = v3(originalPos.x, originalPos.y + startOffsetY, originalPos.z);

            targetNode.setPosition(startPos);
            targetNode.active = true;

            let tw = tween(targetNode);

            tw = tw.to(duration * 0.6, { position: originalPos }, { easing: 'bounceOut' })
                .call(() => targetNode.setPosition(originalPos))
                .call(() => resolve(targetNode));

            tw.start();
        });
    }

    /** 翻转动画 */
    public static flip(options: {
        node: Node;
        axis: 'x' | 'y';
        duration?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { axis, duration = 0.5 } = options;

            if (!targetNode) {
                console.warn('TweenTool.flip: node is null');
                resolve(targetNode);
                return;
            }

            tween(targetNode)
                .to(duration, { scale: axis === 'x' ? v3(0, 1, 1) : v3(1, 0, 1) }, { easing: 'quadOut' })
                .to(duration, { scale: v3(1, 1, 1) }, { easing: 'quadIn' })
                .call(() => resolve(targetNode))
                .start();
        });
    }

    /** 颜色渐变动画 */
    public static colorTransition(options: {
        target: Node | Sprite;
        targetColor: Color;
        duration?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const { target, targetColor, duration = 0.3 } = options;

            if (!target) {
                console.warn('TweenTool.colorTransition: target is null');
                resolve(null);
                return;
            }

            let sprite: Sprite;
            let targetNode: Node;

            if (target instanceof Sprite) {
                sprite = target;
                targetNode = target.node;
            } else if (target instanceof Node) {
                targetNode = target;
                sprite = target.getComponent(Sprite);
                if (!sprite) {
                    console.warn('TweenTool.colorTransition: target node has no Sprite component');
                    resolve(targetNode);
                    return;
                }
            } else {
                console.warn('TweenTool.colorTransition: invalid target type');
                resolve(null);
                return;
            }

            tween(sprite)
                .to(duration, { color: targetColor })
                .call(() => resolve(targetNode))
                .start();
        });
    }

    /** 抖动旋转动画 */
    public static wiggle(options: {
        node: Node;
        duration?: number;
        strength?: number;
        shakes?: number;
        rotationAngle?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { duration = 0.5, strength = 5, shakes = 5, rotationAngle = 5 } = options;

            if (!targetNode) {
                console.warn('TweenTool.wiggle: node is null');
                resolve(targetNode);
                return;
            }

            const originalPos = targetNode.getPosition();
            const originalRotation = targetNode.rotation.clone();
            const shakeTime = duration / shakes;
            const targetQuatLeft = quat();
            const targetQuatRight = quat();
            Quat.fromEuler(targetQuatLeft, 0, 0, rotationAngle);
            Quat.fromEuler(targetQuatRight, 0, 0, -rotationAngle);

            let tw = tween(targetNode);

            for (let i = 0; i < shakes; i++) {
                const randX = (Math.random() - 0.5) * 2 * strength;
                const randY = (Math.random() - 0.5) * 2 * strength;
                const movePos = v3(originalPos.x + randX, originalPos.y + randY, originalPos.z);
                const halfShakeTime = shakeTime / 2;
                const quarterShakeTime = shakeTime / 4;

                const rotationTween = tween(targetNode)
                    .to(quarterShakeTime, { rotation: i % 2 === 0 ? targetQuatLeft : targetQuatRight }, { easing: 'sineOut' })
                    .to(quarterShakeTime, { rotation: originalRotation }, { easing: 'sineIn' })
                    .to(quarterShakeTime, { rotation: i % 2 === 0 ? targetQuatRight : targetQuatLeft }, { easing: 'sineOut' })
                    .to(quarterShakeTime, { rotation: originalRotation }, { easing: 'sineIn' });

                const positionTween = tween(targetNode)
                    .to(halfShakeTime, { position: movePos }, { easing: 'sineOut' })
                    .to(halfShakeTime, { position: originalPos }, { easing: 'sineIn' });

                tw = tw.parallel(positionTween, rotationTween);
            }

            tw.call(() => {
                if (targetNode.isValid) {
                    targetNode.setPosition(originalPos);
                    targetNode.setRotation(originalRotation);
                }
            }).call(() => resolve(targetNode));
            tw.start();
        });
    }

    /** 数字计数动画 */
    public static numberCounting(options: {
        node: Node;
        targetValue: number;
        duration?: number;
        prefix?: string;
        suffix?: string;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { targetValue, duration = 1, prefix = '', suffix = '' } = options;

            if (!targetNode || !targetNode.isValid) {
                console.warn('TweenTool.numberCounting: node is invalid');
                resolve(targetNode);
                return;
            }

            const label = targetNode.getComponent(Label);
            if (!label) {
                console.warn('TweenTool.numberCounting: node has no Label component');
                resolve(targetNode);
                return;
            }

            const startValue = 0;
            const startTime = Date.now();

            const update = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / (duration * 1000), 1);
                const currentValue = Math.floor(startValue + (targetValue - startValue) * progress);
                label.string = `${prefix}${currentValue}${suffix}`;

                if (progress < 1) {
                    requestAnimationFrame(update);
                } else {
                    resolve(targetNode);
                }
            };

            update();
        });
    }

    /** 打字机效果 */
    public static typewriter(options: {
        node: Node;
        text: string;
        duration?: number;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const targetNode: Node = options.node;
            const { text, duration = 1 } = options;

            if (!targetNode || !targetNode.isValid) {
                console.warn('TweenTool.typewriter: node is invalid');
                resolve(targetNode);
                return;
            }

            const label = targetNode.getComponent(Label);
            if (!label) {
                console.warn('TweenTool.typewriter: node has no Label component');
                resolve(targetNode);
                return;
            }

            const startTime = Date.now();
            const totalLength = text.length;

            const update = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / (duration * 1000), 1);
                const currentLength = Math.floor(totalLength * progress);
                label.string = text.substring(0, currentLength);

                if (progress < 1) {
                    requestAnimationFrame(update);
                } else {
                    resolve(targetNode);
                }
            };

            update();
        });
    }

    /** 延迟指定时间 */
    public static delay(seconds: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, seconds * 1000));
    }

    /** 停止指定节点的所有动画 */
    public static stop(targetNode: Node, includeChildren: boolean = false): Node {
        if (!targetNode || !targetNode.isValid) {
            console.warn('TweenTool.stop: target node is invalid');
            return targetNode;
        }

        Tween.stopAllByTarget(targetNode);
        if (includeChildren) {
            targetNode.children.forEach(child => {
                Tween.stopAllByTarget(child);
            });
        }
        return targetNode;
    }

    /** 停止多个节点的所有动画 */
    public static stopNodes(nodes: Node[], includeChildren: boolean = false): Node {
        if (!nodes || nodes.length === 0) {
            console.warn('TweenTool.stopNodes: nodes array is empty');
            return null;
        }

        nodes.forEach(node => {
            this.stop(node, includeChildren);
        });
        return nodes[0];
    }

    /** 暂停指定节点的所有动画 */
    public static pause(targetNode: Node, includeChildren: boolean = false): Node {
        if (!targetNode || !targetNode.isValid) {
            console.warn('TweenTool.pause: target node is invalid');
            return targetNode;
        }

        Tween.pauseAllByTarget(targetNode);
        if (includeChildren) {
            targetNode.children.forEach(child => {
                Tween.pauseAllByTarget(child);
            });
        }
        return targetNode;
    }

    /** 暂停多个节点的所有动画 */
    public static pauseNodes(nodes: Node[], includeChildren: boolean = false): Node {
        if (!nodes || nodes.length === 0) {
            console.warn('TweenTool.pauseNodes: nodes array is empty');
            return null;
        }

        nodes.forEach(node => {
            this.pause(node, includeChildren);
        });
        return nodes[0];
    }

    /** 恢复指定节点的所有动画 */
    public static resume(targetNode: Node, includeChildren: boolean = false): Node {
        if (!targetNode || !targetNode.isValid) {
            console.warn('TweenTool.resume: target node is invalid');
            return targetNode;
        }

        Tween.resumeAllByTarget(targetNode);
        if (includeChildren) {
            targetNode.children.forEach(child => {
                Tween.resumeAllByTarget(child);
            });
        }
        return targetNode;
    }

    /** 恢复多个节点的所有动画 */
    public static resumeNodes(nodes: Node[], includeChildren: boolean = false): Node {
        if (!nodes || nodes.length === 0) {
            console.warn('TweenTool.resumeNodes: nodes array is empty');
            return null;
        }

        nodes.forEach(node => {
            this.resume(node, includeChildren);
        });
        return nodes[0];
    }

    /** 节点缩放动画 */
    public static scaleTo(options: {
        node: Node;
        fromScale?: number | Vec3;
        toScale: number | Vec3;
        duration?: number;
        easing?: TweenEasing | string;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const { node, fromScale = 1, toScale, duration = 0.2, easing = 'sineOut' } = options;
            if (!node) {
                console.warn('TweenTool.scaleTo: node is null');
                resolve(node);
                return;
            }
            Tween.stopAllByTarget(node);
            
            if (fromScale !== undefined) {
                if (typeof fromScale === 'number') {
                    node.setScale(fromScale, fromScale, fromScale);
                } else {
                    node.setScale(fromScale);
                }
            }
            let targetScale: Vec3;
            if (typeof toScale === 'number') {
                targetScale = new Vec3(toScale, toScale, toScale);
            } else {
                targetScale = toScale;
            }
            tween(node)
                .to(duration, { scale: targetScale }, { easing: easing as any })
                .call(() => resolve(node))
                .start();
        });
    }

    /** 屏幕滑入滑出动画 */
    public static screenSlide(options: {
        node: Node;
        direction: 'left' | 'right' | 'top' | 'bottom';
        inOrOut: 'in' | 'out';
        duration?: number;
        fade?: boolean;
    }): Promise<Node> {
        return new Promise((resolve) => {
            const { node, direction, inOrOut, duration = 0.4, fade = true } = options;
            const size = node.parent ? node.parent.getComponent(UITransform)?.contentSize : view.getVisibleSize();
            let startPos = node.position.clone();
            let endPos = node.position.clone();

            let offsetX = 0, offsetY = 0;
            switch (direction) {
                case 'left': offsetX = -size.width; break;
                case 'right': offsetX = size.width; break;
                case 'top': offsetY = size.height; break;
                case 'bottom': offsetY = -size.height; break;
            }
            if (inOrOut === 'in') {
                startPos = new Vec3(offsetX, offsetY, 0);
                endPos = new Vec3(0, 0, 0);
            } else {
                startPos = new Vec3(0, 0, 0);
                endPos = new Vec3(offsetX, offsetY, 0);
            }

            let uiOpacity = node.getComponent(UIOpacity);
            if (fade) {
                if (!uiOpacity) uiOpacity = node.addComponent(UIOpacity);
                uiOpacity.opacity = inOrOut === 'in' ? 0 : 255;
            }

            node.setPosition(startPos);

            const tw = tween(node)
                .to(duration, { position: endPos }, { easing: 'cubicOut' });

            if (fade) {
                tween(uiOpacity)
                    .to(duration, { opacity: inOrOut === 'in' ? 255 : 0 }, { easing: 'cubicOut' })
                    .call(() => resolve(node))
                    .start();
            } else {
                tw.call(() => resolve(node)).start();
            }
            if (!fade) tw.start();
        });
    }

    /** 弹窗显示动画 */
    static showPopup(node: Node, duration: number = 0.25): Promise<void> {
        return new Promise(resolve => {
            node.active = true;
            node.setScale(new Vec3(0.8, 0.8, 0.8));
            let uiOpacity = node.getComponent(UIOpacity);
            if (!uiOpacity) {
                uiOpacity = node.addComponent(UIOpacity);
            }
            uiOpacity.opacity = 0;
            tween(node)
                .to(duration, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
                .start();
            tween(uiOpacity)
                .to(duration, { opacity: 255 }, { easing: 'backOut' })
                .call(() => resolve())
                .start();
        });
    }

    /** 弹窗隐藏动画 */
    static hidePopup(node: Node, duration: number = 0.2): Promise<void> {
        return new Promise(resolve => {
            let uiOpacity = node.getComponent(UIOpacity);
            if (!uiOpacity) {
                uiOpacity = node.addComponent(UIOpacity);
            }
            tween(node)
                .to(duration, { scale: new Vec3(0.8, 0.8, 0.8) }, { easing: 'quadIn' })
                .start();
            tween(uiOpacity)
                .to(duration, { opacity: 0 }, { easing: 'quadIn' })
                .call(() => {
                    node.active = false;
                    resolve();
                })
                .start();
        });
    }
}
