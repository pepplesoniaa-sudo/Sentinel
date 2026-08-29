Date: 2026-08-29
Goal: Create the design token file

Date: 2026-08-29
Goal:Create log in and sign up form
Error observed: Also define the standard property 'background-clip' for compatibility"

🔍 Why This Warning Occurred:
When creating gradient text effects in CSS, vendor-prefixed properties like -webkit-background-clip: text; are used so older WebKit/Blink browsers (like Safari and older Chrome/Edge builds) crop the background gradient to the shape of the text.

Modern CSS standards specifications standardized background-clip: text; as the official property name. IDE CSS linters flag a warning whenever a vendor-prefixed property (like -webkit-background-clip) is present without its standard counterpart (background-clip), to prevent cross-browser compatibility issues.

🛠️ Solution Applied
Added the standard background-clip: text; property directly below -webkit-background-clip: text; in 

convert-tokens.js
 and regenerated 

dist/index.html
:

css
h1 {
  font-size: 2.75rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  margin-bottom: 12px;
  background: linear-gradient(to right, #ffffff, #c4b5fd);
  -webkit-background-clip: text; /* Legacy WebKit support */
  background-clip: text;         /* Standard CSS specification */
  -webkit-text-fill-color: transparent;
}
The warning has been completely resolved.