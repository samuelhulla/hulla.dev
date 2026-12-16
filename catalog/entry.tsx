import {createRoot} from 'react-dom/client'
import * as examples from './examples'
import Frame from './Frame'
for (const element of document.querySelectorAll<HTMLElement>('[data-native-demo]')) {
 const Example=examples[element.dataset.nativeDemo as keyof typeof examples]
 createRoot(element).render(<Frame><Example/></Frame>)
}
