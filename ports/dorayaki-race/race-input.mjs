// A second finger or a non-left mouse button must not consume a jump.
export const primaryJumpPointer=event=>event?.isPrimary===true&&event.button===0;
