import { Separator } from "../native/separator"
import { View } from "react-native"
import { Text } from "../native/typography"

export default function SeparatorExample() {
  return (
    <View style={{ gap: 16 }}>
      <Text testID="native-description">Horizontal separation</Text>
      <Separator />
      <View style={{ flexDirection: "row", gap: 16 }}>
        <Text>First</Text>
        <Separator orientation="vertical" />
        <Text>Second</Text>
      </View>
    </View>
  )
}
