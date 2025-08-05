/**
 * Dining Room Interactive Map Editor
 * A web-based interactive map editor for creating clickable areas on images
 */

class DiningRoomMapper {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.image = document.getElementById('diningRoomImage');
        this.imageContainer = document.getElementById('imageContainer');
        this.uploadArea = document.getElementById('uploadArea');
        this.tooltip = document.getElementById('tooltip');
        
        this.shapes = [];
        this.currentTool = 'rectangle';
        this.isDrawing = false;
        this.startX = 0;
        this.startY = 0;
        this.tempShape = null;
        
        // Polygon drawing state
        this.polygonPoints = [];
        this.isDrawingPolygon = false;
        
        // Moving state
        this.selectedShape = null;
        this.isMoving = false;
        this.moveStartX = 0;
        this.moveStartY = 0;
        this.spacePressed = false;
        
        // Edit state
        this.isEditing = false;
        this.editingPoint = null;
        this.resizeHandle = null;
        this.isResizing = false;
        
        // Zoom state
        this.zoomLevel = 1;
        this.minZoom = 0.1;
        this.maxZoom = 5;
        this.zoomStep = 0.2;
        
        this.setupEventListeners();
        this.resizeCanvas();
    }

    setupEventListeners() {
        // Tool buttons
        document.getElementById('rectangleBtn').addEventListener('click', () => this.setTool('rectangle'));
        document.getElementById('circleBtn').addEventListener('click', () => this.setTool('circle'));
        document.getElementById('polygonBtn').addEventListener('click', () => this.setTool('polygon'));
        document.getElementById('selectBtn').addEventListener('click', () => this.setTool('select'));
        document.getElementById('moveBtn').addEventListener('click', () => this.setTool('move'));
        document.getElementById('editBtn').addEventListener('click', () => this.setTool('edit'));
        document.getElementById('zoomInBtn').addEventListener('click', () => this.zoomIn());
        document.getElementById('zoomOutBtn').addEventListener('click', () => this.zoomOut());
        document.getElementById('resetZoomBtn').addEventListener('click', () => this.resetZoom());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearAll());
        
        // File upload
        document.getElementById('imageUpload').addEventListener('change', (e) => this.handleImageUpload(e));
        document.getElementById('exportBtn').addEventListener('click', () => this.exportData());
        document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
        document.getElementById('importFile').addEventListener('change', (e) => this.importData(e));
        
        // Drag and drop
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('dragover');
        });
        
        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('dragover');
        });
        
        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.loadImage(files[0]);
            }
        });
        
        // Canvas events
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('dblclick', (e) => this.handleDoubleClick(e));
        this.canvas.addEventListener('contextmenu', (e) => this.handleRightClick(e));
        
        // Keyboard events for spacebar
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // Touch events for mobile
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));
        
        // Window resize
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Mouse wheel zoom
        this.imageContainer.addEventListener('wheel', (e) => this.handleWheel(e));
        
        // Image load
        this.image.addEventListener('load', () => this.resizeCanvas());
    }

    setTool(tool) {
        // Finish polygon if switching tools
        if (this.isDrawingPolygon && tool !== 'polygon') {
            this.finishPolygon();
        }
        
        this.currentTool = tool;
        this.selectedShape = null;
        document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(tool + 'Btn').classList.add('active');
        
        if (tool === 'select' || tool === 'move' || tool === 'edit') {
            this.canvas.style.cursor = 'pointer';
        } else if (tool === 'polygon') {
            this.canvas.style.cursor = 'crosshair';
        } else {
            this.canvas.style.cursor = 'crosshair';
        }
        
        // Reset edit state when switching tools
        if (tool !== 'edit') {
            this.isEditing = false;
            this.editingPoint = null;
            this.resizeHandle = null;
            this.isResizing = false;
        }
    }

    handleImageUpload(e) {
        const file = e.target.files[0];
        if (file) {
            this.loadImage(file);
        }
    }

    loadImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.image.src = e.target.result;
            this.image.style.display = 'block';
            this.uploadArea.style.display = 'none';
            this.shapes = [];
            this.zoomLevel = 1; // Reset zoom when loading new image
            this.updateShapeList();
        };
        reader.readAsDataURL(file);
    }

    resizeCanvas() {
        if (this.image.style.display === 'none') return;
        
        // Apply zoom to image
        const naturalWidth = this.image.naturalWidth;
        const naturalHeight = this.image.naturalHeight;
        const displayWidth = naturalWidth * this.zoomLevel;
        const displayHeight = naturalHeight * this.zoomLevel;
        
        // Set image size with zoom
        this.image.style.width = displayWidth + 'px';
        this.image.style.height = displayHeight + 'px';
        
        // Update canvas to match image
        this.canvas.width = displayWidth;
        this.canvas.height = displayHeight;
        this.canvas.style.left = (this.image.offsetLeft) + 'px';
        this.canvas.style.top = (this.image.offsetTop) + 'px';
        
        this.redrawShapes();
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        // Get canvas coordinates
        const canvasX = (e.clientX - rect.left) * scaleX;
        const canvasY = (e.clientY - rect.top) * scaleY;
        
        // Convert to image coordinates (relative to original image size)
        return {
            x: canvasX / this.zoomLevel,
            y: canvasY / this.zoomLevel
        };
    }

    getTouchPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        // Get canvas coordinates
        const canvasX = (e.touches[0].clientX - rect.left) * scaleX;
        const canvasY = (e.touches[0].clientY - rect.top) * scaleY;
        
        // Convert to image coordinates (relative to original image size)
        return {
            x: canvasX / this.zoomLevel,
            y: canvasY / this.zoomLevel
        };
    }

    // Convert image coordinates to canvas coordinates for drawing
    toCanvasCoords(imageCoord) {
        return {
            x: imageCoord.x * this.zoomLevel,
            y: imageCoord.y * this.zoomLevel
        };
    }

    // Convert image dimensions to canvas dimensions for drawing
    toCanvasSize(imageSize) {
        return imageSize * this.zoomLevel;
    }

    handleMouseDown(e) {
        const pos = this.getMousePos(e);
        
        if (this.currentTool === 'select') return;
        
        if (this.currentTool === 'edit') {
            // Check for polygon point editing
            if (this.selectedShape && this.selectedShape.type === 'polygon') {
                const pointIndex = this.getPolygonPointAt(pos.x, pos.y, this.selectedShape);
                if (pointIndex !== -1) {
                    this.editingPoint = pointIndex;
                    this.isEditing = true;
                    this.canvas.style.cursor = 'grabbing';
                    return;
                }
            }
            
            // Check for resize handles
            if (this.selectedShape && (this.selectedShape.type === 'rectangle' || this.selectedShape.type === 'circle')) {
                const handle = this.getResizeHandleAt(pos.x, pos.y, this.selectedShape);
                if (handle) {
                    this.resizeHandle = handle;
                    this.isResizing = true;
                    this.canvas.style.cursor = 'nw-resize';
                    return;
                }
            }
            
            // Select shape for editing
            const clickedShape = this.getShapeAtPosition(pos.x, pos.y);
            this.selectedShape = clickedShape;
            this.redrawShapes();
            return;
        }
        
        if (this.currentTool === 'move') {
            const clickedShape = this.getShapeAtPosition(pos.x, pos.y);
            if (clickedShape && this.spacePressed) {
                this.selectedShape = clickedShape;
                this.isMoving = true;
                this.moveStartX = pos.x;
                this.moveStartY = pos.y;
                this.canvas.style.cursor = 'grabbing';
            }
            return;
        }
        
        if (this.currentTool === 'polygon') return;
        
        this.isDrawing = true;
        this.startX = pos.x;
        this.startY = pos.y;
    }

    handleMouseMove(e) {
        const pos = this.getMousePos(e);
        
        // Handle polygon point editing
        if (this.isEditing && this.editingPoint !== null && this.selectedShape) {
            this.selectedShape.points[this.editingPoint] = { x: pos.x, y: pos.y };
            this.redrawShapes();
            return;
        }
        
        // Handle shape resizing
        if (this.isResizing && this.resizeHandle && this.selectedShape) {
            this.resizeShape(this.selectedShape, this.resizeHandle, pos);
            this.redrawShapes();
            return;
        }
        
        // Handle shape moving
        if (this.isMoving && this.selectedShape) {
            const deltaX = pos.x - this.moveStartX;
            const deltaY = pos.y - this.moveStartY;
            
            if (this.selectedShape.type === 'polygon') {
                this.selectedShape.points = this.selectedShape.points.map(point => ({
                    x: point.x + deltaX,
                    y: point.y + deltaY
                }));
            } else {
                this.selectedShape.x += deltaX;
                this.selectedShape.y += deltaY;
            }
            
            this.moveStartX = pos.x;
            this.moveStartY = pos.y;
            this.redrawShapes();
            return;
        }
        
        // Handle cursor changes in edit mode
        if (this.currentTool === 'edit' && this.selectedShape) {
            if (this.selectedShape.type === 'polygon') {
                const pointIndex = this.getPolygonPointAt(pos.x, pos.y, this.selectedShape);
                if (pointIndex !== -1) {
                    this.canvas.style.cursor = 'grab';
                } else {
                    const edge = this.getPolygonEdgeAt(pos.x, pos.y, this.selectedShape);
                    this.canvas.style.cursor = edge ? 'copy' : 'pointer';
                }
            } else if (this.selectedShape.type === 'rectangle' || this.selectedShape.type === 'circle') {
                const handle = this.getResizeHandleAt(pos.x, pos.y, this.selectedShape);
                this.canvas.style.cursor = handle ? 'nw-resize' : 'pointer';
            }
        }
        
        // Handle polygon preview
        if (this.currentTool === 'polygon' && this.isDrawingPolygon) {
            this.redrawShapes();
            this.drawPolygonPreview(pos);
            return;
        }
        
        if (!this.isDrawing || this.currentTool === 'select' || this.currentTool === 'move' || this.currentTool === 'edit') return;
        
        this.redrawShapes();
        this.drawTempShape(this.startX, this.startY, pos.x, pos.y);
    }

    handleMouseUp(e) {
        if (this.isEditing) {
            this.isEditing = false;
            this.editingPoint = null;
            this.canvas.style.cursor = 'pointer';
            return;
        }
        
        if (this.isResizing) {
            this.isResizing = false;
            this.resizeHandle = null;
            this.canvas.style.cursor = 'pointer';
            return;
        }
        
        if (this.isMoving) {
            this.isMoving = false;
            this.canvas.style.cursor = 'pointer';
            return;
        }
        
        if (!this.isDrawing || this.currentTool === 'select' || this.currentTool === 'move' || this.currentTool === 'polygon' || this.currentTool === 'edit') return;
        
        const pos = this.getMousePos(e);
        this.isDrawing = false;
        
        const width = Math.abs(pos.x - this.startX);
        const height = Math.abs(pos.y - this.startY);
        
        if (width > 10 && height > 10) {
            const shape = {
                id: Date.now(),
                type: this.currentTool,
                x: Math.min(this.startX, pos.x),
                y: Math.min(this.startY, pos.y),
                width: width,
                height: height,
                label: `${this.currentTool} ${this.shapes.length + 1}`,
                description: 'Click to edit description'
            };
            
            this.shapes.push(shape);
            this.redrawShapes();
            this.updateShapeList();
        }
    }

    handleTouchStart(e) {
        e.preventDefault();
        if (this.currentTool === 'select') return;
        
        const pos = this.getTouchPos(e);
        this.isDrawing = true;
        this.startX = pos.x;
        this.startY = pos.y;
    }

    handleTouchMove(e) {
        e.preventDefault();
        if (!this.isDrawing || this.currentTool === 'select') return;
        
        const pos = this.getTouchPos(e);
        this.redrawShapes();
        this.drawTempShape(this.startX, this.startY, pos.x, pos.y);
    }

    handleTouchEnd(e) {
        e.preventDefault();
        if (!this.isDrawing || this.currentTool === 'select') return;
        
        this.isDrawing = false;
        
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const touch = e.changedTouches[0];
        
        // Get canvas coordinates and convert to image coordinates
        const canvasPos = {
            x: (touch.clientX - rect.left) * scaleX,
            y: (touch.clientY - rect.top) * scaleY
        };
        const pos = {
            x: canvasPos.x / this.zoomLevel,
            y: canvasPos.y / this.zoomLevel
        };
        
        const width = Math.abs(pos.x - this.startX);
        const height = Math.abs(pos.y - this.startY);
        
        if (width > 10 && height > 10) {
            const shape = {
                id: Date.now(),
                type: this.currentTool,
                x: Math.min(this.startX, pos.x),
                y: Math.min(this.startY, pos.y),
                width: width,
                height: height,
                label: `${this.currentTool} ${this.shapes.length + 1}`,
                description: 'Click to edit description'
            };
            
            this.shapes.push(shape);
            this.redrawShapes();
            this.updateShapeList();
        }
    }

    handleClick(e) {
        const pos = this.getMousePos(e);
        
        // Handle polygon point adding
        if (this.currentTool === 'polygon') {
            if (!this.isDrawingPolygon) {
                this.isDrawingPolygon = true;
                this.polygonPoints = [];
            }
            
            this.polygonPoints.push({ x: pos.x, y: pos.y });
            this.redrawShapes();
            this.drawPolygonInProgress();
            return;
        }
        
        if (this.currentTool === 'select') {
            const clickedShape = this.getShapeAtPosition(pos.x, pos.y);
            
            if (clickedShape) {
                this.showTooltip(e, clickedShape);
            } else {
                this.hideTooltip();
            }
            return;
        }
        
        if (this.currentTool === 'move') {
            const clickedShape = this.getShapeAtPosition(pos.x, pos.y);
            this.selectedShape = clickedShape;
            this.redrawShapes();
            return;
        }
    }

    getShapeAtPosition(x, y) {
        for (let i = this.shapes.length - 1; i >= 0; i--) {
            const shape = this.shapes[i];
            
            if (shape.type === 'rectangle') {
                if (x >= shape.x && x <= shape.x + shape.width &&
                    y >= shape.y && y <= shape.y + shape.height) {
                    return shape;
                }
            } else if (shape.type === 'circle') {
                const centerX = shape.x + shape.width / 2;
                const centerY = shape.y + shape.height / 2;
                const radius = Math.min(shape.width, shape.height) / 2;
                const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
                
                if (distance <= radius) {
                    return shape;
                }
            } else if (shape.type === 'polygon') {
                if (this.isPointInPolygon(x, y, shape.points)) {
                    return shape;
                }
            }
        }
        return null;
    }

    showTooltip(e, shape) {
        this.tooltip.innerHTML = `<strong>${shape.label}</strong><br>${shape.description}`;
        this.tooltip.style.display = 'block';
        this.tooltip.style.left = (e.clientX + 10) + 'px';
        this.tooltip.style.top = (e.clientY - 10) + 'px';
    }

    hideTooltip() {
        this.tooltip.style.display = 'none';
    }

    drawTempShape(x1, y1, x2, y2) {
        // Convert image coordinates to canvas coordinates
        const canvasPos1 = this.toCanvasCoords({x: x1, y: y1});
        const canvasPos2 = this.toCanvasCoords({x: x2, y: y2});
        
        const width = Math.abs(canvasPos2.x - canvasPos1.x);
        const height = Math.abs(canvasPos2.y - canvasPos1.y);
        const x = Math.min(canvasPos1.x, canvasPos2.x);
        const y = Math.min(canvasPos1.y, canvasPos2.y);
        
        this.ctx.strokeStyle = '#007bff';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        
        if (this.currentTool === 'rectangle') {
            this.ctx.strokeRect(x, y, width, height);
        } else if (this.currentTool === 'circle') {
            const radius = Math.min(width, height) / 2;
            const centerX = x + width / 2;
            const centerY = y + height / 2;
            
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
    }

    redrawShapes() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.shapes.forEach(shape => {
            const isSelected = this.selectedShape === shape;
            this.ctx.strokeStyle = isSelected ? '#007bff' : '#dc3545';
            this.ctx.fillStyle = isSelected ? 'rgba(0, 123, 255, 0.3)' : 'rgba(220, 53, 69, 0.2)';
            this.ctx.lineWidth = isSelected ? 3 : 2;
            
            if (shape.type === 'rectangle') {
                // Convert image coordinates to canvas coordinates
                const canvasPos = this.toCanvasCoords({x: shape.x, y: shape.y});
                const canvasWidth = this.toCanvasSize(shape.width);
                const canvasHeight = this.toCanvasSize(shape.height);
                
                this.ctx.fillRect(canvasPos.x, canvasPos.y, canvasWidth, canvasHeight);
                this.ctx.strokeRect(canvasPos.x, canvasPos.y, canvasWidth, canvasHeight);
                
                // Draw resize handles if in edit mode and selected
                if (isSelected && this.currentTool === 'edit') {
                    this.drawResizeHandles(shape);
                }
            } else if (shape.type === 'circle') {
                const canvasPos = this.toCanvasCoords({x: shape.x, y: shape.y});
                const canvasWidth = this.toCanvasSize(shape.width);
                const canvasHeight = this.toCanvasSize(shape.height);
                const radius = Math.min(canvasWidth, canvasHeight) / 2;
                const centerX = canvasPos.x + canvasWidth / 2;
                const centerY = canvasPos.y + canvasHeight / 2;
                
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.stroke();
                
                // Draw resize handles if in edit mode and selected
                if (isSelected && this.currentTool === 'edit') {
                    this.drawResizeHandles(shape);
                }
            } else if (shape.type === 'polygon') {
                this.drawPolygon(shape.points, true);
                
                // Draw edit points if in edit mode and selected
                if (isSelected && this.currentTool === 'edit') {
                    this.drawPolygonEditPoints(shape);
                }
            }
        });
    }

    updateShapeList() {
        const container = document.getElementById('shapes');
        container.innerHTML = '';
        
        this.shapes.forEach(shape => {
            const div = document.createElement('div');
            div.className = 'shape-item';
            div.innerHTML = `
                <div>
                    <input type="text" value="${shape.label}" onchange="mapper.updateShapeLabel(${shape.id}, this.value)">
                    <input type="text" value="${shape.description}" onchange="mapper.updateShapeDescription(${shape.id}, this.value)">
                </div>
                <button onclick="mapper.deleteShape(${shape.id})">Delete</button>
            `;
            container.appendChild(div);
        });
    }

    updateShapeLabel(id, label) {
        const shape = this.shapes.find(s => s.id === id);
        if (shape) {
            shape.label = label;
        }
    }

    updateShapeDescription(id, description) {
        const shape = this.shapes.find(s => s.id === id);
        if (shape) {
            shape.description = description;
        }
    }

    deleteShape(id) {
        this.shapes = this.shapes.filter(s => s.id !== id);
        this.redrawShapes();
        this.updateShapeList();
    }

    clearAll() {
        if (confirm('Are you sure you want to clear all shapes?')) {
            this.shapes = [];
            this.redrawShapes();
            this.updateShapeList();
        }
    }

    exportData() {
        const data = {
            shapes: this.shapes,
            imageData: this.image.src,
            timestamp: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'dining-room-map.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    importData(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.shapes) {
                    this.shapes = data.shapes;
                }
                
                if (data.imageData) {
                    this.image.src = data.imageData;
                    this.image.style.display = 'block';
                    this.uploadArea.style.display = 'none';
                }
                
                this.redrawShapes();
                this.updateShapeList();
                
                alert('Data imported successfully!');
            } catch (error) {
                alert('Error importing data: ' + error.message);
            }
        };
        reader.readAsText(file);
    }
    
    handleDoubleClick(e) {
        if (this.currentTool === 'polygon' && this.isDrawingPolygon) {
            this.finishPolygon();
            return;
        }
        
        // Handle adding points to polygon edges in edit mode
        if (this.currentTool === 'edit' && this.selectedShape && this.selectedShape.type === 'polygon') {
            const pos = this.getMousePos(e);
            
            // Check if double-click is on an existing point (don't add if so)
            const pointIndex = this.getPolygonPointAt(pos.x, pos.y, this.selectedShape);
            if (pointIndex !== -1) {
                return; // Don't add point if clicking on existing point
            }
            
            // Check if double-click is on an edge
            const edge = this.getPolygonEdgeAt(pos.x, pos.y, this.selectedShape);
            if (edge) {
                // Add new point at the clicked position
                this.selectedShape.points.splice(edge.insertIndex, 0, { x: pos.x, y: pos.y });
                this.redrawShapes();
            }
        }
    }
    
    handleKeyDown(e) {
        if (e.code === 'Space') {
            e.preventDefault();
            this.spacePressed = true;
            if (this.currentTool === 'move') {
                this.canvas.style.cursor = 'grab';
            }
        }
    }
    
    handleKeyUp(e) {
        if (e.code === 'Space') {
            e.preventDefault();
            this.spacePressed = false;
            if (this.currentTool === 'move') {
                this.canvas.style.cursor = 'pointer';
            }
        }
    }
    
    finishPolygon() {
        if (this.polygonPoints.length >= 3) {
            const shape = {
                id: Date.now(),
                type: 'polygon',
                points: [...this.polygonPoints],
                label: `polygon ${this.shapes.length + 1}`,
                description: 'Click to edit description'
            };
            
            this.shapes.push(shape);
            this.updateShapeList();
        }
        
        this.isDrawingPolygon = false;
        this.polygonPoints = [];
        this.redrawShapes();
    }
    
    drawPolygonInProgress() {
        if (this.polygonPoints.length < 2) return;
        
        // Convert points to canvas coordinates
        const canvasPoints = this.polygonPoints.map(point => this.toCanvasCoords(point));
        
        this.ctx.strokeStyle = '#007bff';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        
        this.ctx.beginPath();
        this.ctx.moveTo(canvasPoints[0].x, canvasPoints[0].y);
        
        for (let i = 1; i < canvasPoints.length; i++) {
            this.ctx.lineTo(canvasPoints[i].x, canvasPoints[i].y);
        }
        
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        
        // Draw points
        this.ctx.fillStyle = '#007bff';
        canvasPoints.forEach(point => {
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, 4, 0, 2 * Math.PI);
            this.ctx.fill();
        });
    }
    
    drawPolygonPreview(currentPos) {
        this.drawPolygonInProgress();
        
        if (this.polygonPoints.length > 0) {
            this.ctx.strokeStyle = '#007bff';
            this.ctx.lineWidth = 1;
            this.ctx.setLineDash([3, 3]);
            
            this.ctx.beginPath();
            const lastPoint = this.polygonPoints[this.polygonPoints.length - 1];
            const canvasLastPoint = this.toCanvasCoords(lastPoint);
            const canvasCurrentPos = this.toCanvasCoords(currentPos);
            this.ctx.moveTo(canvasLastPoint.x, canvasLastPoint.y);
            this.ctx.lineTo(canvasCurrentPos.x, canvasCurrentPos.y);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
    }
    
    drawPolygon(points, fill = false) {
        if (points.length < 3) return;
        
        // Convert all points to canvas coordinates
        const canvasPoints = points.map(point => this.toCanvasCoords(point));
        
        this.ctx.beginPath();
        this.ctx.moveTo(canvasPoints[0].x, canvasPoints[0].y);
        
        for (let i = 1; i < canvasPoints.length; i++) {
            this.ctx.lineTo(canvasPoints[i].x, canvasPoints[i].y);
        }
        
        this.ctx.closePath();
        
        if (fill) {
            this.ctx.fill();
        }
        this.ctx.stroke();
    }
    
    isPointInPolygon(x, y, points) {
        let inside = false;
        
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            if (((points[i].y > y) !== (points[j].y > y)) &&
                (x < (points[j].x - points[i].x) * (y - points[i].y) / (points[j].y - points[i].y) + points[i].x)) {
                inside = !inside;
            }
        }
        
        return inside;
    }
    
    handleRightClick(e) {
        e.preventDefault();
        
        if (this.currentTool === 'edit' && this.selectedShape && this.selectedShape.type === 'polygon') {
            const pos = this.getMousePos(e);
            const pointIndex = this.getPolygonPointAt(pos.x, pos.y, this.selectedShape);
            
            if (pointIndex !== -1 && this.selectedShape.points.length > 3) {
                this.selectedShape.points.splice(pointIndex, 1);
                this.redrawShapes();
            }
        }
    }
    
    getPolygonPointAt(x, y, shape) {
        const threshold = 8;
        
        // Convert mouse position to canvas coordinates for comparison
        const canvasMousePos = this.toCanvasCoords({x: x, y: y});
        
        for (let i = 0; i < shape.points.length; i++) {
            const point = shape.points[i];
            const canvasPoint = this.toCanvasCoords(point);
            const distance = Math.sqrt((canvasMousePos.x - canvasPoint.x) ** 2 + (canvasMousePos.y - canvasPoint.y) ** 2);
            
            if (distance <= threshold) {
                return i;
            }
        }
        
        return -1;
    }
    
    getPolygonEdgeAt(x, y, shape) {
        const threshold = 8;
        
        for (let i = 0; i < shape.points.length; i++) {
            const p1 = shape.points[i];
            const p2 = shape.points[(i + 1) % shape.points.length];
            
            // Check if point is close to the edge between p1 and p2
            const distance = this.distanceToLineSegment(x, y, p1, p2);
            
            if (distance <= threshold) {
                return {
                    edgeIndex: i,
                    insertIndex: i + 1,
                    point1: p1,
                    point2: p2
                };
            }
        }
        
        return null;
    }
    
    distanceToLineSegment(px, py, p1, p2) {
        // Calculate distance from point (px, py) to line segment p1-p2
        const A = px - p1.x;
        const B = py - p1.y;
        const C = p2.x - p1.x;
        const D = p2.y - p1.y;
        
        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        
        if (lenSq === 0) {
            // p1 and p2 are the same point
            return Math.sqrt(A * A + B * B);
        }
        
        let param = dot / lenSq;
        let xx, yy;
        
        if (param < 0) {
            xx = p1.x;
            yy = p1.y;
        } else if (param > 1) {
            xx = p2.x;
            yy = p2.y;
        } else {
            xx = p1.x + param * C;
            yy = p1.y + param * D;
        }
        
        const dx = px - xx;
        const dy = py - yy;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    getResizeHandleAt(x, y, shape) {
        const handleSize = 8;
        const handles = this.getResizeHandles(shape);
        
        // Convert mouse position to canvas coordinates for comparison
        const canvasPos = this.toCanvasCoords({x: x, y: y});
        
        for (const [name, handle] of Object.entries(handles)) {
            if (canvasPos.x >= handle.x - handleSize && canvasPos.x <= handle.x + handleSize &&
                canvasPos.y >= handle.y - handleSize && canvasPos.y <= handle.y + handleSize) {
                return name;
            }
        }
        
        return null;
    }
    
    getResizeHandles(shape) {
        if (shape.type === 'rectangle') {
            // Return handles in canvas coordinates
            const canvasPos = this.toCanvasCoords({x: shape.x, y: shape.y});
            const canvasWidth = this.toCanvasSize(shape.width);
            const canvasHeight = this.toCanvasSize(shape.height);
            
            return {
                'nw': { x: canvasPos.x, y: canvasPos.y },
                'ne': { x: canvasPos.x + canvasWidth, y: canvasPos.y },
                'sw': { x: canvasPos.x, y: canvasPos.y + canvasHeight },
                'se': { x: canvasPos.x + canvasWidth, y: canvasPos.y + canvasHeight },
                'n': { x: canvasPos.x + canvasWidth / 2, y: canvasPos.y },
                's': { x: canvasPos.x + canvasWidth / 2, y: canvasPos.y + canvasHeight },
                'e': { x: canvasPos.x + canvasWidth, y: canvasPos.y + canvasHeight / 2 },
                'w': { x: canvasPos.x, y: canvasPos.y + canvasHeight / 2 }
            };
        } else if (shape.type === 'circle') {
            const canvasPos = this.toCanvasCoords({x: shape.x, y: shape.y});
            const canvasWidth = this.toCanvasSize(shape.width);
            const canvasHeight = this.toCanvasSize(shape.height);
            const centerX = canvasPos.x + canvasWidth / 2;
            const centerY = canvasPos.y + canvasHeight / 2;
            const radius = Math.min(canvasWidth, canvasHeight) / 2;
            
            return {
                'n': { x: centerX, y: centerY - radius },
                's': { x: centerX, y: centerY + radius },
                'e': { x: centerX + radius, y: centerY },
                'w': { x: centerX - radius, y: centerY }
            };
        }
        
        return {};
    }
    
    drawResizeHandles(shape) {
        const handles = this.getResizeHandles(shape);
        const handleSize = 6;
        
        this.ctx.fillStyle = '#007bff';
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        
        for (const handle of Object.values(handles)) {
            this.ctx.fillRect(handle.x - handleSize, handle.y - handleSize, handleSize * 2, handleSize * 2);
            this.ctx.strokeRect(handle.x - handleSize, handle.y - handleSize, handleSize * 2, handleSize * 2);
        }
    }
    
    drawPolygonEditPoints(shape) {
        this.ctx.fillStyle = '#007bff';
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        
        // Draw existing points
        shape.points.forEach(point => {
            const canvasPoint = this.toCanvasCoords(point);
            this.ctx.beginPath();
            this.ctx.arc(canvasPoint.x, canvasPoint.y, 6, 0, 2 * Math.PI);
            this.ctx.fill();
            this.ctx.stroke();
        });
        
        // Draw edge midpoints as small plus signs to indicate where new points can be added
        this.ctx.fillStyle = '#28a745';
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i < shape.points.length; i++) {
            const p1 = shape.points[i];
            const p2 = shape.points[(i + 1) % shape.points.length];
            
            // Calculate midpoint
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            const canvasMid = this.toCanvasCoords({x: midX, y: midY});
            
            // Draw small plus sign
            const size = 3;
            this.ctx.beginPath();
            this.ctx.moveTo(canvasMid.x - size, canvasMid.y);
            this.ctx.lineTo(canvasMid.x + size, canvasMid.y);
            this.ctx.moveTo(canvasMid.x, canvasMid.y - size);
            this.ctx.lineTo(canvasMid.x, canvasMid.y + size);
            this.ctx.stroke();
        }
    }
    
    resizeShape(shape, handle, pos) {
        if (shape.type === 'rectangle') {
            const originalRight = shape.x + shape.width;
            const originalBottom = shape.y + shape.height;
            
            switch (handle) {
                case 'nw':
                    shape.width = originalRight - pos.x;
                    shape.height = originalBottom - pos.y;
                    shape.x = pos.x;
                    shape.y = pos.y;
                    break;
                case 'ne':
                    shape.width = pos.x - shape.x;
                    shape.height = originalBottom - pos.y;
                    shape.y = pos.y;
                    break;
                case 'sw':
                    shape.width = originalRight - pos.x;
                    shape.height = pos.y - shape.y;
                    shape.x = pos.x;
                    break;
                case 'se':
                    shape.width = pos.x - shape.x;
                    shape.height = pos.y - shape.y;
                    break;
                case 'n':
                    shape.height = originalBottom - pos.y;
                    shape.y = pos.y;
                    break;
                case 's':
                    shape.height = pos.y - shape.y;
                    break;
                case 'e':
                    shape.width = pos.x - shape.x;
                    break;
                case 'w':
                    shape.width = originalRight - pos.x;
                    shape.x = pos.x;
                    break;
            }
            
            // Ensure minimum size
            if (shape.width < 20) {
                shape.width = 20;
                if (handle.includes('w')) {
                    shape.x = originalRight - 20;
                }
            }
            if (shape.height < 20) {
                shape.height = 20;
                if (handle.includes('n')) {
                    shape.y = originalBottom - 20;
                }
            }
        } else if (shape.type === 'circle') {
            const centerX = shape.x + shape.width / 2;
            const centerY = shape.y + shape.height / 2;
            
            let newRadius;
            switch (handle) {
                case 'n':
                case 's':
                    newRadius = Math.abs(pos.y - centerY);
                    break;
                case 'e':
                case 'w':
                    newRadius = Math.abs(pos.x - centerX);
                    break;
            }
            
            newRadius = Math.max(newRadius, 10); // Minimum radius
            
            shape.width = newRadius * 2;
            shape.height = newRadius * 2;
            shape.x = centerX - newRadius;
            shape.y = centerY - newRadius;
        }
    }
    
    zoomIn() {
        if (this.zoomLevel < this.maxZoom) {
            this.zoomLevel = Math.min(this.maxZoom, this.zoomLevel + this.zoomStep);
            this.resizeCanvas();
        }
    }
    
    zoomOut() {
        if (this.zoomLevel > this.minZoom) {
            this.zoomLevel = Math.max(this.minZoom, this.zoomLevel - this.zoomStep);
            this.resizeCanvas();
        }
    }
    
    resetZoom() {
        this.zoomLevel = 1;
        this.resizeCanvas();
    }
    
    handleWheel(e) {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            
            const delta = e.deltaY;
            if (delta < 0) {
                this.zoomIn();
            } else {
                this.zoomOut();
            }
        }
    }
}

// Initialize the app
const mapper = new DiningRoomMapper();

// Set default tool
mapper.setTool('rectangle');

// Prevent space bar from scrolling the page
window.addEventListener('keydown', function(e) {
    if(e.keyCode === 32 && e.target === document.body) {
        e.preventDefault();
    }
});