import React, { memo, forwardRef, useCallback, type ComponentRef } from 'react';
import {
  DimensionValue,
  StyleProp,
  StyleSheet,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
  TextInputProps,
} from 'react-native';
import { IconClose, IconSearch } from '@/assets/icon';
import { ms, s } from '../../../theme/Responsive';

export interface AppInputSearchProps extends Omit<TextInputProps, 'onChangeText'> {
  onChangeText: (v: string) => void;
  onPressSearch?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  stroke?: string;
  fill?: string;
  isLoading?: boolean;
  right?: boolean;
  width?: DimensionValue;
  showIconRemove?: boolean;
}

const NOOP = () => {};

const AppInputSearch = forwardRef<ComponentRef<typeof TextInput>, AppInputSearchProps>(
  (props, ref) => {
    const {
      onChangeText,
      onPressSearch,
      placeholder = 'Tìm kiếm sản phẩm',
      value,
      onPressIn = NOOP,
      containerStyle,
      inputStyle,
      editable = true,
      width,
      right = false,
      stroke,
      fill,
      onSubmitEditing,
      showIconRemove = true,
      keyboardType = 'default',
      ...rest
    } = props;

    const handleClearText = useCallback(() => {
      onChangeText('');
    }, [onChangeText]);

    const SearchIcon = <IconSearch stroke={stroke} fill={fill} />;
    const hasValue = Boolean(value && value.length > 0);

    return (
      <View style={[styles.container, width !== undefined ? { width } : undefined, containerStyle]}>
        {!right && SearchIcon}

        <TextInput
          ref={ref}
          value={value}
          keyboardType={keyboardType}
          maxLength={255}
          onPressIn={onPressIn}
          placeholder={placeholder}
          placeholderTextColor="#949494"
          onChangeText={onChangeText}
          editable={editable}
          onSubmitEditing={onSubmitEditing}
          allowFontScaling={false}
          style={[styles.input, !right && styles.inputLeftIcon, inputStyle]}
          {...rest}
        />

        {showIconRemove && hasValue && !right ? (
          <TouchableOpacity
            style={styles.buttonRemove}
            onPress={handleClearText}
            activeOpacity={0.7}
            hitSlop={12}>
            <IconClose width={16} height={16} fill="#949494" />
          </TouchableOpacity>
        ) : null}

        {right && (
          <TouchableOpacity onPress={onPressSearch} activeOpacity={0.7} style={styles.rightIcon}>
            {SearchIcon}
          </TouchableOpacity>
        )}
      </View>
    );
  },
);

export default memo(AppInputSearch);

const styles = StyleSheet.create({
  container: {
    height: ms(40),
    borderRadius: ms(32),
    paddingHorizontal: s(12),
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#BEBEBE',
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    fontWeight: '500',
    color: '#333333',
    fontSize: ms(14),
    paddingVertical: 0,
    height: '100%',
  },
  inputLeftIcon: {
    marginLeft: s(8),
  },
  buttonRemove: {
    padding: s(4),
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightIcon: {
    paddingLeft: s(8),
  },
});
