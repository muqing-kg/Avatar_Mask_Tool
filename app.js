/**
 * 头像遮罩工具
 * 功能：将用户上传的图片与遮罩图片合成圆形头像，支持遮罩旋转动画
 * - 关闭动画：静态PNG导出
 * - 开启动画：遮罩旋转动画预览 + GIF导出
 */

class AvatarMaskTool {
    constructor() {
        // DOM 元素
        this.selectImageBtn = document.getElementById('selectImageBtn');
        this.imageInput = document.getElementById('imageInput');
        this.selectMaskBtn = document.getElementById('selectMaskBtn');
        this.maskInput = document.getElementById('maskInput');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.downloadBtnText = document.getElementById('downloadBtnText');
        this.animationToggle = document.getElementById('animationToggle');
        this.animationLabel = document.getElementById('animationLabel');
        this.speedSlider = document.getElementById('speedSlider');
        this.speedValue = document.getElementById('speedValue');
        this.clockwiseBtn = document.getElementById('clockwiseBtn');
        this.counterClockwiseBtn = document.getElementById('counterClockwiseBtn');
        this.scaleSlider = document.getElementById('scaleSlider');
        this.scaleInput = document.getElementById('scaleInput');
        this.previewCanvas = document.getElementById('previewCanvas');
        this.previewPlaceholder = document.getElementById('previewPlaceholder');
        this.previewContainer = document.getElementById('previewContainer');
        this.imageInfo = document.getElementById('imageInfo');
        this.maskInfo = document.getElementById('maskInfo');
        this.progressModal = document.getElementById('progressModal');
        this.progressTitle = document.getElementById('progressTitle');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.fileSizeText = document.getElementById('fileSizeText');

        // Canvas 上下文
        this.ctx = this.previewCanvas.getContext('2d');

        // 状态
        this.userImage = null;
        this.maskImage = null;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        // 动画状态
        this.isAnimating = false;
        this.animationAngle = 0;
        this.animationFrameId = null;
        this.rotationSpeed = 0.02; // 默认旋转速度
        this.rotationDirection = 1; // 1为顺时针，-1为逆时针

        // 遮罩圆形参数
        this.circleRadiusRatio = 0.43;

        // 初始化
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadDefaultMask();
    }

    bindEvents() {
        // 选择图片
        this.selectImageBtn.addEventListener('click', () => this.imageInput.click());
        this.imageInput.addEventListener('change', (e) => this.handleImageSelect(e));

        // 选择遮罩
        this.selectMaskBtn.addEventListener('click', () => this.maskInput.click());
        this.maskInput.addEventListener('change', (e) => this.handleMaskSelect(e));

        // 下载按钮
        this.downloadBtn.addEventListener('click', () => this.download());

        // 动画开关
        this.animationToggle.addEventListener('change', () => this.handleAnimationToggle());

        // 旋转速度控制
        this.speedSlider.addEventListener('input', (e) => this.handleSpeedChange(e.target.value));

        // 旋转方向控制
        this.clockwiseBtn.addEventListener('click', () => this.setRotationDirection(1));
        this.counterClockwiseBtn.addEventListener('click', () => this.setRotationDirection(-1));

        // 缩放控制
        this.scaleSlider.addEventListener('input', (e) => this.handleScaleChange(e.target.value));
        this.scaleInput.addEventListener('change', (e) => this.handleScaleChange(e.target.value));

        // 拖拽移动
        this.previewCanvas.addEventListener('mousedown', (e) => this.startDrag(e));
        document.addEventListener('mousemove', (e) => this.drag(e));
        document.addEventListener('mouseup', () => this.endDrag());

        // 滚轮缩放
        this.previewCanvas.addEventListener('wheel', (e) => this.handleWheel(e));

        // 触摸支持
        this.previewCanvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        this.previewCanvas.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        this.previewCanvas.addEventListener('touchend', () => this.endDrag());

        // 拖放支持
        this.previewContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.previewContainer.style.background = 'rgba(99, 102, 241, 0.1)';
        });
        this.previewContainer.addEventListener('dragleave', () => {
            this.previewContainer.style.backgroundColor = '#ffffff';
        });
        this.previewContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            this.previewContainer.style.backgroundColor = '#ffffff';
            if (e.dataTransfer.files.length > 0) {
                this.loadImage(e.dataTransfer.files[0]);
            }
        });
    }

    /**
     * 加载默认遮罩图片
     */
    loadDefaultMask() {
        const img = new Image();
        img.onload = () => {
            this.maskImage = img;
            this.maskInfo.textContent = `GoogleOne.png (${img.width}×${img.height})`;
            this.render();
        };
        img.onerror = () => {
            console.error('无法加载默认遮罩图片');
            this.maskInfo.textContent = '加载失败';
        };
        img.src = 'GoogleOne.png';
    }

    /**
     * 处理图片选择
     */
    handleImageSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.loadImage(file);
        }
    }

    /**
     * 加载图片
     */
    loadImage(file) {
        if (!file.type.startsWith('image/')) {
            alert('请选择有效的图片文件');
            return;
        }

        // 停止之前的GIF动画
        this.stopGifAnimation();

        const reader = new FileReader();
        reader.onload = (e) => {
            const arrayBuffer = e.target.result;
            const uint8Array = new Uint8Array(arrayBuffer);

            // 检测是否为GIF（魔数为GIF87a或GIF89a）
            const isGif = uint8Array[0] === 0x47 && uint8Array[1] === 0x49 && uint8Array[2] === 0x46;

            if (isGif) {
                this.loadGifImage(uint8Array, file.name);
            } else {
                this.loadStaticImage(arrayBuffer, file.name);
            }
        };
        reader.readAsArrayBuffer(file);
    }

    /**
     * 加载静态图片
     */
    loadStaticImage(arrayBuffer, fileName) {
        const blob = new Blob([arrayBuffer]);
        const url = URL.createObjectURL(blob);
        const img = new Image();

        img.onload = () => {
            this.userImage = img;
            this.userImageFrames = null; // 清除GIF帧
            this.imageInfo.textContent = `${fileName} (${img.width}×${img.height})`;

            this.resetTransform();
            this.downloadBtn.disabled = false;
            this.previewPlaceholder.classList.add('hidden');
            this.render();

            URL.revokeObjectURL(url);
        };
        img.src = url;
    }

    /**
     * 加载GIF图片并解析帧
     */
    loadGifImage(uint8Array, fileName) {
        try {
            const gifReader = new GifReader(uint8Array);
            const { width, height } = gifReader;
            const numFrames = gifReader.numFrames();

            if (numFrames <= 1) {
                // 单帧GIF，作为静态图片处理
                this.loadStaticImage(uint8Array.buffer, fileName);
                return;
            }

            // 解析所有帧
            const frames = [];
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = width;
            tempCanvas.height = height;
            const tempCtx = tempCanvas.getContext('2d');

            // 用于处理帧间的dispose模式
            let previousImageData = null;

            for (let i = 0; i < numFrames; i++) {
                const frameInfo = gifReader.frameInfo(i);

                // 创建帧的像素数据
                const framePixels = new Uint8Array(width * height * 4);

                // 如果需要，恢复之前的帧
                if (previousImageData && frameInfo.disposal !== 2) {
                    framePixels.set(previousImageData);
                }

                // 解码当前帧
                gifReader.decodeAndBlitFrameRGBA(i, framePixels);

                // 创建ImageData并绘制到canvas
                const imageData = new ImageData(new Uint8ClampedArray(framePixels), width, height);
                tempCtx.putImageData(imageData, 0, 0);

                // 保存为Image对象
                const frameImage = new Image();
                frameImage.src = tempCanvas.toDataURL();

                frames.push({
                    image: frameImage,
                    delay: Math.max(frameInfo.delay * 10, 50), // 转换为毫秒，最小50ms
                    disposal: frameInfo.disposal
                });

                // 保存当前帧用于下一帧的处理
                if (frameInfo.disposal !== 2) {
                    previousImageData = new Uint8Array(framePixels);
                }
            }

            // 等待所有帧图片加载完成
            Promise.all(frames.map(f => new Promise(resolve => {
                if (f.image.complete) resolve();
                else f.image.onload = resolve;
            }))).then(() => {
                this.userImage = frames[0].image;
                this.userImageFrames = frames;
                this.currentGifFrame = 0;
                this.imageInfo.textContent = `${fileName} (${width}×${height}, ${numFrames}帧 GIF)`;

                this.resetTransform();
                this.downloadBtn.disabled = false;
                this.previewPlaceholder.classList.add('hidden');

                // 开始GIF动画
                this.startGifAnimation();
            });

        } catch (error) {
            console.error('解析GIF失败:', error);
            // 回退到静态图片加载
            this.loadStaticImage(uint8Array.buffer, fileName);
        }
    }

    /**
     * 开始GIF帧动画
     */
    startGifAnimation() {
        if (!this.userImageFrames || this.gifAnimationId) return;

        const playNextFrame = () => {
            const frame = this.userImageFrames[this.currentGifFrame];
            this.userImage = frame.image;
            this.render();

            this.currentGifFrame = (this.currentGifFrame + 1) % this.userImageFrames.length;

            this.gifAnimationId = setTimeout(playNextFrame, frame.delay);
        };

        playNextFrame();
    }

    /**
     * 停止GIF帧动画
     */
    stopGifAnimation() {
        if (this.gifAnimationId) {
            clearTimeout(this.gifAnimationId);
            this.gifAnimationId = null;
        }
    }


    /**
     * 处理遮罩选择
     */
    handleMaskSelect(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const img = new Image();
                img.onload = () => {
                    this.maskImage = img;
                    this.maskInfo.textContent = `${file.name} (${img.width}×${img.height})`;
                    this.render();
                };
                img.src = evt.target.result;
            };
            reader.readAsDataURL(file);
        }
    }

    /**
     * 处理动画开关
     */
    handleAnimationToggle() {
        this.isAnimating = this.animationToggle.checked;

        if (this.isAnimating) {
            this.animationLabel.textContent = '开启 (动画GIF)';
            this.downloadBtnText.textContent = '下载 GIF';
            this.startAnimation();
        } else {
            this.animationLabel.textContent = '关闭 (静态PNG)';
            this.downloadBtnText.textContent = '下载 PNG';
            this.stopAnimation();
            this.animationAngle = 0;
            this.render();
        }
    }

    /**
     * 开始动画
     */
    startAnimation() {
        if (this.animationFrameId) return;

        const animate = () => {
            this.animationAngle += this.rotationSpeed * this.rotationDirection;
            // 处理角度超出范围
            if (this.animationAngle >= Math.PI * 2) {
                this.animationAngle -= Math.PI * 2;
            } else if (this.animationAngle < 0) {
                this.animationAngle += Math.PI * 2;
            }
            this.render();
            this.animationFrameId = requestAnimationFrame(animate);
        };

        this.animationFrameId = requestAnimationFrame(animate);
    }

    /**
     * 停止动画
     */
    stopAnimation() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    /**
     * 处理旋转速度变化
     */
    handleSpeedChange(value) {
        const speed = parseInt(value);
        this.speedValue.textContent = speed;
        this.rotationSpeed = 0.005 + (speed - 1) * 0.005;
    }

    /**
     * 重置变换
     */
    resetTransform() {
        if (!this.userImage || !this.maskImage) return;

        const maskCenterX = this.maskImage.width / 2;
        const maskCenterY = this.maskImage.height / 2;

        const circleRadius = Math.min(this.maskImage.width, this.maskImage.height) * this.circleRadiusRatio;
        const targetSize = circleRadius * 2;
        const imgSize = Math.min(this.userImage.width, this.userImage.height);
        this.scale = targetSize / imgSize;

        const scalePercent = Math.round(this.scale * 100);
        this.scaleSlider.value = Math.min(300, Math.max(10, scalePercent));
        this.scaleInput.value = scalePercent;

        this.offsetX = maskCenterX - (this.userImage.width * this.scale) / 2;
        this.offsetY = maskCenterY - (this.userImage.height * this.scale) / 2;
    }

    /**
     * 设置旋转方向
     */
    setRotationDirection(direction) {
        this.rotationDirection = direction;

        // 更新按钮状态
        if (direction === 1) {
            this.clockwiseBtn.classList.add('active');
            this.counterClockwiseBtn.classList.remove('active');
        } else {
            this.clockwiseBtn.classList.remove('active');
            this.counterClockwiseBtn.classList.add('active');
        }
    }

    /**
     * 处理缩放变化
     */
    handleScaleChange(value) {
        const newScale = parseInt(value) / 100;
        if (isNaN(newScale) || newScale < 0.1 || newScale > 5) return;

        if (this.userImage && this.maskImage) {
            const maskCenterX = this.maskImage.width / 2;
            const maskCenterY = this.maskImage.height / 2;

            const imgCenterX = this.offsetX + (this.userImage.width * this.scale) / 2;
            const imgCenterY = this.offsetY + (this.userImage.height * this.scale) / 2;

            const relativeX = imgCenterX - maskCenterX;
            const relativeY = imgCenterY - maskCenterY;

            this.scale = newScale;

            this.offsetX = maskCenterX + relativeX - (this.userImage.width * this.scale) / 2;
            this.offsetY = maskCenterY + relativeY - (this.userImage.height * this.scale) / 2;
        } else {
            this.scale = newScale;
        }

        this.scaleSlider.value = value;
        this.scaleInput.value = value;

        if (!this.isAnimating) {
            this.render();
        }
    }

    /**
     * 开始拖拽
     */
    startDrag(e) {
        if (!this.userImage) return;
        this.isDragging = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.previewCanvas.style.cursor = 'grabbing';
    }

    /**
     * 拖拽中
     */
    drag(e) {
        if (!this.isDragging || !this.userImage) return;

        const deltaX = e.clientX - this.lastMouseX;
        const deltaY = e.clientY - this.lastMouseY;

        const rect = this.previewCanvas.getBoundingClientRect();
        const scaleX = this.previewCanvas.width / rect.width;
        const scaleY = this.previewCanvas.height / rect.height;

        this.offsetX += deltaX * scaleX;
        this.offsetY += deltaY * scaleY;

        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;

        if (!this.isAnimating) {
            this.render();
        }
    }

    /**
     * 结束拖拽
     */
    endDrag() {
        this.isDragging = false;
        this.previewCanvas.style.cursor = 'move';
    }

    /**
     * 处理滚轮缩放
     */
    handleWheel(e) {
        if (!this.userImage) return;
        e.preventDefault();

        const delta = e.deltaY > 0 ? -5 : 5;
        const newValue = Math.min(300, Math.max(10, parseInt(this.scaleSlider.value) + delta));
        this.handleScaleChange(newValue);
    }

    /**
     * 触摸开始
     */
    handleTouchStart(e) {
        if (!this.userImage || e.touches.length !== 1) return;
        e.preventDefault();
        this.isDragging = true;
        this.lastMouseX = e.touches[0].clientX;
        this.lastMouseY = e.touches[0].clientY;
    }

    /**
     * 触摸移动
     */
    handleTouchMove(e) {
        if (!this.isDragging || e.touches.length !== 1) return;
        e.preventDefault();

        const deltaX = e.touches[0].clientX - this.lastMouseX;
        const deltaY = e.touches[0].clientY - this.lastMouseY;

        const rect = this.previewCanvas.getBoundingClientRect();
        const scaleX = this.previewCanvas.width / rect.width;
        const scaleY = this.previewCanvas.height / rect.height;

        this.offsetX += deltaX * scaleX;
        this.offsetY += deltaY * scaleY;

        this.lastMouseX = e.touches[0].clientX;
        this.lastMouseY = e.touches[0].clientY;

        if (!this.isAnimating) {
            this.render();
        }
    }

    /**
     * 渲染圆形头像到画布
     * 头像区域是透明的，只显示用户图片和遮罩
     */
    renderCircular(ctx, size, angle = 0) {
        if (!this.maskImage) return;

        const centerX = size / 2;
        const centerY = size / 2;
        const radius = size / 2;
        const scaleFactor = size / this.maskImage.width;

        // 清空画布（透明）
        ctx.clearRect(0, 0, size, size);

        // 创建圆形裁剪区域
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.clip();

        // 绘制用户图片（不旋转）
        if (this.userImage) {
            const scaledOffsetX = this.offsetX * scaleFactor;
            const scaledOffsetY = this.offsetY * scaleFactor;
            const scaledDrawWidth = this.userImage.width * this.scale * scaleFactor;
            const scaledDrawHeight = this.userImage.height * this.scale * scaleFactor;

            ctx.drawImage(this.userImage, scaledOffsetX, scaledOffsetY, scaledDrawWidth, scaledDrawHeight);
        }

        // 绘制遮罩（旋转）
        ctx.translate(centerX, centerY);
        ctx.rotate(angle);
        ctx.translate(-centerX, -centerY);
        ctx.drawImage(this.maskImage, 0, 0, size, size);

        ctx.restore();
    }

    /**
     * 渲染画布（用于预览）
     */
    render() {
        if (!this.maskImage) return;

        const size = this.maskImage.width;
        this.previewCanvas.width = size;
        this.previewCanvas.height = size;

        this.renderCircular(this.ctx, size, this.isAnimating ? this.animationAngle : 0);
    }

    /**
     * 下载（根据动画开关和文件类型决定格式）
     * - 关闭动画 + 静态图片 → PNG静态
     * - 关闭动画 + GIF → GIF（用户GIF动，外圈不动）
     * - 开启动画 + 静态图片 → GIF（外圈旋转动画）
     * - 开启动画 + GIF → GIF（用户GIF + 外圈同时动）
     */
    download() {
        const hasUserGifFrames = this.userImageFrames && this.userImageFrames.length > 1;

        if (this.isAnimating) {
            // 动画模式：始终下载GIF
            this.downloadGifAnimated();
        } else {
            // 静态模式
            if (hasUserGifFrames) {
                // 用户上传的是GIF：下载GIF但外圈不动
                this.downloadGifStatic();
            } else {
                // 静态图片：下载PNG
                this.downloadPng();
            }
        }
    }

    /**
     * 下载 PNG（静态圆形头像，透明背景）
     */
    downloadPng() {
        if (!this.userImage || !this.maskImage) {
            alert('请先选择图片');
            return;
        }

        const size = this.maskImage.width;
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = size;
        tempCanvas.height = size;
        const tempCtx = tempCanvas.getContext('2d');

        this.renderCircular(tempCtx, size, 0);

        const link = document.createElement('a');
        link.download = 'avatar_circular.png';
        link.href = tempCanvas.toDataURL('image/png');
        link.click();
    }

    /**
     * 下载 GIF（用户GIF动画，外圈不动）
     */
    async downloadGifStatic() {
        if (!this.userImage || !this.maskImage || !this.userImageFrames) {
            alert('请先选择图片');
            return;
        }

        this.progressModal.classList.add('show');
        this.updateProgress(0);

        try {
            const gifSize = 240;
            const frameCount = this.userImageFrames.length;

            const gif = new GIF({
                workers: 2,
                quality: 10,
                width: gifSize,
                height: gifSize,
                workerScript: 'gif.worker.js'
            });

            for (let i = 0; i < frameCount; i++) {
                const frame = this.userImageFrames[i];
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = gifSize;
                tempCanvas.height = gifSize;
                const tempCtx = tempCanvas.getContext('2d');

                // 白色背景
                tempCtx.fillStyle = 'white';
                tempCtx.beginPath();
                tempCtx.arc(gifSize / 2, gifSize / 2, gifSize / 2, 0, Math.PI * 2);
                tempCtx.fill();

                // 临时切换用户图片为当前帧
                const originalImage = this.userImage;
                this.userImage = frame.image;

                // 渲染当前帧（外圈不旋转）
                this.renderCircular(tempCtx, gifSize, 0);

                // 恢复原图片
                this.userImage = originalImage;

                gif.addFrame(tempCanvas, { delay: frame.delay, copy: true });
                this.updateProgress(Math.round((i + 1) / frameCount * 50));
            }

            gif.on('progress', (p) => {
                this.updateProgress(50 + Math.round(p * 50));
            });

            gif.on('finished', (blob) => {
                // 显示文件大小
                const fileSizeKB = (blob.size / 1024).toFixed(2);
                const fileSizeMB = (blob.size / 1024 / 1024).toFixed(2);
                const sizeText = blob.size > 1024 * 1024
                    ? `${fileSizeMB} MB`
                    : `${fileSizeKB} KB`;

                this.progressTitle.textContent = '生成完成！';
                this.fileSizeText.textContent = `文件大小: ${sizeText}`;
                this.fileSizeText.style.display = 'block';

                // 下载文件
                const link = document.createElement('a');
                link.download = 'avatar_animated.gif';
                link.href = URL.createObjectURL(blob);
                link.click();
                URL.revokeObjectURL(link.href);

                // 延迟关闭弹窗让用户看到文件大小
                setTimeout(() => {
                    this.progressModal.classList.remove('show');
                    this.progressTitle.textContent = '正在生成 GIF...';
                    this.fileSizeText.style.display = 'none';
                }, 3000);
            });

            gif.render();

        } catch (error) {
            console.error('生成GIF失败:', error);
            this.progressModal.classList.remove('show');
            alert('生成GIF失败，请重试');
        }
    }

    /**
     * 下载 GIF（动画模式：遮罩旋转 + 用户GIF帧）
     */
    async downloadGifAnimated() {
        if (!this.userImage || !this.maskImage) {
            alert('请先选择图片');
            return;
        }

        this.progressModal.classList.add('show');
        this.updateProgress(0);

        try {
            const gifSize = 240;

            // 判断是用户GIF动画还是遮罩旋转动画
            const hasUserGifFrames = this.userImageFrames && this.userImageFrames.length > 1;

            const gif = new GIF({
                workers: 2,
                quality: 10,
                width: gifSize,
                height: gifSize,
                workerScript: 'gif.worker.js'
            });

            if (hasUserGifFrames) {
                // 用户上传的是GIF + 开启动画模式
                // 使用固定帧率合成，两个动画独立不互相干扰

                // 固定帧延迟30fps（约33ms每帧），保证流畅
                const fixedFrameDelay = 33;

                // 计算用户GIF总时长
                let userGifDuration = 0;
                for (const frame of this.userImageFrames) {
                    userGifDuration += frame.delay;
                }

                // 根据用户设置的旋转速度计算外圈旋转一圈的时长
                // rotationSpeed范围0.005-0.05对应速度1-10
                // 速度1时一圈5秒(5000ms)，速度10时一圈0.5秒(500ms)
                const rotationDuration = 5000 / (this.rotationSpeed / 0.005);

                // 输出GIF时长取两者中较长的（至少完成一圈外圈旋转）
                const outputDuration = Math.max(userGifDuration, rotationDuration);
                const outputFrameCount = Math.ceil(outputDuration / fixedFrameDelay);

                for (let i = 0; i < outputFrameCount; i++) {
                    const tempCanvas = document.createElement('canvas');
                    tempCanvas.width = gifSize;
                    tempCanvas.height = gifSize;
                    const tempCtx = tempCanvas.getContext('2d');

                    // 白色背景
                    tempCtx.fillStyle = 'white';
                    tempCtx.beginPath();
                    tempCtx.arc(gifSize / 2, gifSize / 2, gifSize / 2, 0, Math.PI * 2);
                    tempCtx.fill();

                    // 当前时间点
                    const currentTime = i * fixedFrameDelay;

                    // 找到对应的用户GIF帧（保持原速度循环播放）
                    const userGifTime = currentTime % userGifDuration;
                    let accumulatedTime = 0;
                    let userFrameIndex = 0;
                    for (let j = 0; j < this.userImageFrames.length; j++) {
                        if (accumulatedTime + this.userImageFrames[j].delay > userGifTime) {
                            userFrameIndex = j;
                            break;
                        }
                        accumulatedTime += this.userImageFrames[j].delay;
                    }

                    // 临时切换用户图片为对应帧
                    const originalImage = this.userImage;
                    this.userImage = this.userImageFrames[userFrameIndex].image;

                    // 计算外圈旋转角度（根据旋转速度独立计算）
                    const angle = (currentTime / rotationDuration) * Math.PI * 2 * this.rotationDirection;
                    this.renderCircular(tempCtx, gifSize, angle);

                    // 恢复原图片
                    this.userImage = originalImage;

                    gif.addFrame(tempCanvas, { delay: fixedFrameDelay, copy: true });
                    this.updateProgress(Math.round((i + 1) / outputFrameCount * 50));
                }
            } else {
                // 静态图片，使用遮罩旋转动画
                // 使用固定30fps保证流畅
                const fixedFrameDelay = 33;

                // 根据用户设置的旋转速度计算一圈的时长
                // 速度1时一圈5秒(5000ms)，速度10时一圈0.5秒(500ms)
                const rotationDuration = 5000 / (this.rotationSpeed / 0.005);
                const frameCount = Math.ceil(rotationDuration / fixedFrameDelay);

                for (let i = 0; i < frameCount; i++) {
                    const tempCanvas = document.createElement('canvas');
                    tempCanvas.width = gifSize;
                    tempCanvas.height = gifSize;
                    const tempCtx = tempCanvas.getContext('2d');

                    // 白色背景
                    tempCtx.fillStyle = 'white';
                    tempCtx.beginPath();
                    tempCtx.arc(gifSize / 2, gifSize / 2, gifSize / 2, 0, Math.PI * 2);
                    tempCtx.fill();

                    const angle = (i / frameCount) * Math.PI * 2 * this.rotationDirection;
                    this.renderCircular(tempCtx, gifSize, angle);

                    gif.addFrame(tempCanvas, { delay: fixedFrameDelay, copy: true });
                    this.updateProgress(Math.round((i + 1) / frameCount * 50));
                }
            }

            gif.on('progress', (p) => {
                this.updateProgress(50 + Math.round(p * 50));
            });

            gif.on('finished', (blob) => {
                // 显示文件大小
                const fileSizeKB = (blob.size / 1024).toFixed(2);
                const fileSizeMB = (blob.size / 1024 / 1024).toFixed(2);
                const sizeText = blob.size > 1024 * 1024
                    ? `${fileSizeMB} MB`
                    : `${fileSizeKB} KB`;

                this.progressTitle.textContent = '生成完成！';
                this.fileSizeText.textContent = `文件大小: ${sizeText}`;
                this.fileSizeText.style.display = 'block';

                // 下载文件
                const link = document.createElement('a');
                link.download = 'avatar_animated.gif';
                link.href = URL.createObjectURL(blob);
                link.click();
                URL.revokeObjectURL(link.href);

                // 延迟关闭弹窗让用户看到文件大小
                setTimeout(() => {
                    this.progressModal.classList.remove('show');
                    this.progressTitle.textContent = '正在生成 GIF...';
                    this.fileSizeText.style.display = 'none';
                }, 3000);
            });

            gif.render();

        } catch (error) {
            console.error('生成GIF失败:', error);
            this.progressModal.classList.remove('show');
            alert('生成GIF失败，请重试');
        }
    }

    /**
     * 更新进度
     */
    updateProgress(percent) {
        this.progressFill.style.width = `${percent}%`;
        this.progressText.textContent = `${percent}%`;
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.avatarTool = new AvatarMaskTool();
});
