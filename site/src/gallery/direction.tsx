import { Button } from "@/components/ui/button"
import { DirectionProvider } from "@/components/ui/direction"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"

export function Direction() {
  return (
    <DirectionProvider dir="rtl">
      <Item variant="outline" dir="rtl">
        <ItemContent>
          <ItemTitle>فاتورة جديدة</ItemTitle>
          <ItemDescription>تستحق خلال ثلاثة أيام</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm">ادفع الآن</Button>
        </ItemActions>
      </Item>
    </DirectionProvider>
  )
}
