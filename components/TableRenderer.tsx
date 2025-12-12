
import React from "react";
import type { TableComponent, Palette } from "../design-service";

export const TableRenderer: React.FC<{ 
    component: TableComponent; 
    palette: Palette;
    onStartInlineEdit?: (e: React.MouseEvent, dataPath: string, styleProps: React.CSSProperties) => void;
    path: string;
    isEditable?: boolean;
    onDirectUpdate?: (path: string, value: any) => void;
}> = ({ component, palette, onStartInlineEdit, path, isEditable, onDirectUpdate }) => {
  const { rows, headerRowCount = 0, fontSize = 16, zebra = true, border, title } = component;
  const lineHeight = Math.round(fontSize * 1.3);

  const containerStyle: React.CSSProperties = {
      border: border && border.width > 0 
          ? `${border.width}px ${border.style} ${border.color}`
          : `1px solid ${palette.secondary + '40'}`
  };

  const rowBorderStyle: React.CSSProperties = {
      borderBottom: `1px solid ${border?.color || palette.secondary + '40'}`
  };
  
  const titleStyle: React.CSSProperties = { color: palette.text, fontSize: `${fontSize * 1.5}px` };
  
  return (
     <div className="w-full h-full flex flex-col p-4">
        {title && (
            <h3 
                className={`text-xl font-bold mb-4 text-center ${isEditable ? 'direct-editable' : ''}`}
                style={titleStyle}
                contentEditable={isEditable}
                suppressContentEditableWarning={true}
                onBlur={(e) => {
                    if (!isEditable || !onDirectUpdate) return;
                    onDirectUpdate(`${path}.title`, e.currentTarget.innerText.trim());
                }}
                onDoubleClick={!isEditable ? (onStartInlineEdit ? (e) => onStartInlineEdit(e, `${path}.title`, titleStyle) : undefined) : undefined}
            >
                {title}
            </h3>
        )}
        <div className="flex-grow overflow-auto rounded-lg" style={containerStyle}>
          <table className="w-full border-collapse">
            <tbody>
              {rows.map((row, ri) => {
                const isHeader = ri < headerRowCount;
                const bg = isHeader ? palette.primary + '20' : zebra && ri % 2 !== 0 ? palette.secondary + '10' : "transparent";
                return (
                  <tr key={ri} style={{ background: bg, ...rowBorderStyle }}>
                    {row.cells.map((cell, ci) => {
                      const cellStyle: React.CSSProperties = {
                            color: palette.text,
                            fontWeight: cell.bold ? 700 : isHeader ? 600 : 400,
                            fontStyle: cell.italic ? "italic" : "normal",
                            textAlign: (cell.align || "left") as React.CSSProperties['textAlign'],
                            fontSize: fontSize,
                            lineHeight: `${lineHeight}px`,
                            wordBreak: "break-word",
                      };
                      return (
                          <td key={ci}
                              colSpan={cell.colSpan || 1}
                              rowSpan={cell.rowSpan || 1}
                              className="px-4 py-3 align-top"
                          >
                            <div
                              className={isEditable ? 'direct-editable' : ''}
                              style={cellStyle}
                              contentEditable={isEditable}
                              suppressContentEditableWarning={true}
                              onBlur={(e) => {
                                  if (!isEditable || !onDirectUpdate) return;
                                  onDirectUpdate(`${path}.rows[${ri}].cells[${ci}].text`, e.currentTarget.innerText.trim());
                              }}
                              onDoubleClick={!isEditable ? (onStartInlineEdit ? (e) => onStartInlineEdit(e, `${path}.rows[${ri}].cells[${ci}].text`, cellStyle) : undefined) : undefined}
                            >
                              {cell.text?.trim() || "—"}
                            </div>
                          </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
    </div>
  );
}
