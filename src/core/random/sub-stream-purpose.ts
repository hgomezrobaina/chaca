/**
 * What a sub-stream is drawn for. Each purpose of a field has its own stream, so
 * turning `possibleNull` on for a field does not shift the values of that field.
 */
export enum SubStreamPurpose {
  Value = "value",
  IsArray = "isArray",
  PossibleNull = "possibleNull",
  Ref = "ref",
}
