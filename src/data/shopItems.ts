export interface ShopItemDef {
  id: string
  name: string
  price: number
  repeatable: boolean
  type: 'consumable' | 'decoration'
}

export const SHOP_ITEMS: ShopItemDef[] = [
  { id: 'cat_treat',    name: 'ขนมแมว',   price: 10,  repeatable: true,  type: 'consumable' },
  { id: 'bench',        name: 'ม้านั่ง',  price: 40,  repeatable: false, type: 'decoration' },
  { id: 'lamp',         name: 'โคมไฟ',    price: 80,  repeatable: false, type: 'decoration' },
  { id: 'flower_tree',  name: 'ต้นไม้ดอก', price: 120, repeatable: false, type: 'decoration' },
]

export const DECORATION_IDS = SHOP_ITEMS
  .filter(item => item.type === 'decoration')
  .map(item => item.id)
