# Dining Room Interactive Map Editor

A web-based interactive map editor for creating clickable areas on dining room images. Perfect for restaurant seating charts, floor plans, or any spatial mapping needs.

## 🚀 Getting Started

1. Open `index.html` in your web browser
2. Upload an image using the file input or drag & drop
3. Start creating interactive areas using the drawing tools

## 🛠️ Tools Overview

### Drawing Tools

#### 📐 Rectangle Tool
- **Purpose**: Create rectangular clickable areas
- **How to use**:
  1. Click the "Rectangle" button in the toolbar
  2. Click and drag on the image to draw a rectangle
  3. Release mouse to finish the rectangle
- **Best for**: Tables, booths, square seating areas

#### ⭕ Circle Tool
- **Purpose**: Create circular/oval clickable areas  
- **How to use**:
  1. Click the "Circle" button in the toolbar
  2. Click and drag on the image to draw a circle
  3. The circle will fit within the rectangle you drag
- **Best for**: Round tables, circular seating areas

#### 🔺 Polygon Tool
- **Purpose**: Create custom shaped areas with multiple points
- **How to use**:
  1. Click the "Polygon" button in the toolbar
  2. Click multiple points around your desired area
  3. Double-click to finish the polygon
- **Best for**: Irregular shapes, complex seating arrangements, custom areas

### Selection & Editing Tools

#### 👆 Select Tool
- **Purpose**: View information about shapes without editing
- **How to use**:
  1. Click the "Select" button in the toolbar
  2. Click on any shape to see its tooltip with label and description
- **Features**: Shows shape information in a tooltip

#### 🤏 Move Tool
- **Purpose**: Reposition existing shapes
- **How to use**:
  1. Click the "Move" button in the toolbar
  2. **Hold SPACE key** + click and drag any shape to move it
  3. Works with all shape types (rectangles, circles, polygons)
- **Tip**: You must hold the SPACE key while dragging to move shapes

#### ✏️ Edit Tool
- **Purpose**: Modify shape properties and geometry
- **How to use**:
  1. Click the "Edit" button in the toolbar
  2. Click on a shape to select it
  3. Different editing options appear based on shape type:

**For Rectangles & Circles:**
- Drag the blue resize handles to change size
- 8 handles for rectangles (corners and sides)
- 4 handles for circles (top, bottom, left, right)

**For Polygons:**
- **Blue circles**: Existing points - drag to move, right-click to remove
- **Green plus signs**: Edge midpoints - double-click to add new points
- Minimum 3 points required (can't delete below this)

### Zoom Controls

#### 🔍 Zoom In
- **Button**: "Zoom In" 
- **Shortcut**: Ctrl/Cmd + Mouse Wheel Up
- **Purpose**: Magnify the image for detailed editing
- **Range**: Up to 500% zoom

#### 🔍 Zoom Out  
- **Button**: "Zoom Out"
- **Shortcut**: Ctrl/Cmd + Mouse Wheel Down
- **Purpose**: Reduce zoom to see more of the image
- **Range**: Down to 10% zoom

#### 🎯 Reset Zoom
- **Button**: "Reset Zoom"
- **Purpose**: Return to 100% (original size)
- **When**: Zoom automatically resets when loading new images

## 📁 File Operations

### 📤 Export JSON
- **Purpose**: Save your work as a JSON file
- **How to use**:
  1. Click "Export JSON" button
  2. File downloads automatically as `dining-room-map.json`
- **Contains**: All shapes, their properties, and the base64 image data

### 📥 Import JSON  
- **Purpose**: Load previously saved work
- **How to use**:
  1. Click "Import JSON" button
  2. Select a previously exported `.json` file
  3. All shapes and the image will be restored

### 🖼️ Image Upload
- **Methods**: 
  - Click "Choose File" button and select an image
  - Drag and drop an image file onto the upload area
- **Supported formats**: JPG, PNG, GIF
- **Note**: Uploading a new image will clear all existing shapes

## ✏️ Shape Management

### Adding Points to Polygons
1. Select the **Edit** tool
2. Click on a polygon to select it
3. **Double-click** on any green plus sign (edge midpoint) to add a new point
4. The new point will be inserted at that location

### Removing Points from Polygons
1. Select the **Edit** tool  
2. Click on a polygon to select it
3. **Right-click** on any blue circle (existing point) to remove it
4. Note: You cannot remove points if only 3 remain (minimum for a polygon)

### Editing Shape Labels & Descriptions
1. After creating shapes, scroll down to the "Clickable Areas" section
2. Each shape has two text fields:
   - **Label**: Short name for the area
   - **Description**: Detailed description shown in tooltips
3. Changes are saved automatically as you type

### Deleting Shapes
- Click the red "Delete" button next to any shape in the "Clickable Areas" list
- Or use "Clear All" to remove all shapes (with confirmation)

## 🎮 Keyboard Shortcuts

- **Space + Drag**: Move shapes (when Move tool is active)
- **Ctrl/Cmd + Mouse Wheel**: Zoom in/out
- **Double-click**: 
  - Finish polygon drawing
  - Add point to polygon edge (in Edit mode)
- **Right-click**: Remove polygon point (in Edit mode)

## 💡 Tips & Best Practices

### For Better Accuracy
1. **Use zoom**: Zoom in when creating detailed shapes
2. **Start with polygons**: For complex shapes, polygons offer the most flexibility
3. **Edit after creation**: Create rough shapes first, then use Edit tool to refine

### For Organizing Work
1. **Name your shapes**: Use descriptive labels like "Table 1", "Booth A", etc.
2. **Add descriptions**: Include capacity, special notes, or other relevant info
3. **Save frequently**: Export your work regularly to avoid losing progress

### For Complex Layouts
1. **Layer approach**: Create main areas first, then add details
2. **Use different shapes**: Rectangles for standard tables, polygons for custom areas
3. **Consistent naming**: Use a naming convention (e.g., "T1", "T2" for tables)

## 🔧 Technical Notes

- **Coordinate system**: Shapes are stored relative to the original image size
- **Zoom independence**: All shapes maintain position and proportion at any zoom level
- **Browser compatibility**: Works in all modern browsers (Chrome, Firefox, Safari, Edge)
- **File formats**: Exports standard JSON format for easy integration with other systems

## 📱 Mobile Support

- Touch-friendly interface
- Tap and drag to create shapes
- Pinch to zoom (on supported devices)
- Responsive design adapts to screen size

## 🚨 Troubleshooting

**Shapes appear in wrong position after zoom:**
- This should not happen with the current version - contact support if it does

**Can't move shapes:**
- Make sure you've selected the Move tool
- Remember to hold SPACE key while dragging

**Polygon won't finish:**
- Double-click to complete polygon drawing
- Make sure you have at least 3 points

**Export file is large:**
- Large image files result in large JSON exports (images are embedded)
- Consider resizing images before upload if file size is a concern

---

**Version**: 2.0  
**Last Updated**: 2025  
**License**: Open Source