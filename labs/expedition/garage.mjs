import {bike} from '../../sites-v23/app/data.ts'
export function garage(all){
 const {km,oil,due,remain}=bike(all)
 return {km,oil,due,remain}
}
