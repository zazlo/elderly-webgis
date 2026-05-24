<template>
  <RouterView />
</template>

<style>
/* 全局下拉框暗色主题 */
.el-select-dropdown {
  background: #1e2433 !important;
  border: 1px solid rgba(16, 185, 129, 0.3) !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4) !important;
}

.el-select-dropdown__item {
  color: #cbd5e1 !important;
  background: transparent !important;
}

.el-select-dropdown__item:hover {
  background: rgba(16, 185, 129, 0.15) !important;
  color: #10b981 !important;
}

.el-select-dropdown__item.is-selected {
  color: #10b981 !important;
  background: rgba(16, 185, 129, 0.2) !important;
  font-weight: 600;
}

.el-select-dropdown__item.is-disabled {
  color: #475569 !important;
}

/* 下拉框输入框暗色主题 */
.el-input__wrapper {
  background: rgba(30, 36, 51, 0.95) !important;
  border-color: rgba(16, 185, 129, 0.3) !important;
  box-shadow: none !important;
}

.el-input__wrapper:hover {
  border-color: rgba(16, 185, 129, 0.5) !important;
}

.el-input__wrapper.is-focus {
  border-color: #10b981 !important;
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2) !important;
}

.el-input__inner {
  color: #e2e8f0 !important;
}

.el-input__inner::placeholder {
  color: #64748b !important;
}

.el-select__caret,
.el-input__icon {
  color: #10b981 !important;
}

/* Popper 箭头 */
.el-popper__arrow::before {
  background: #1e2433 !important;
  border: 1px solid rgba(16, 185, 129, 0.3) !important;
}

/* 滚动条 */
.el-select-dropdown__wrap::-webkit-scrollbar {
  width: 6px;
}

.el-select-dropdown__wrap::-webkit-scrollbar-track {
  background: rgba(16, 185, 129, 0.05);
}

.el-select-dropdown__wrap::-webkit-scrollbar-thumb {
  background: rgba(16, 185, 129, 0.3);
  border-radius: 3px;
}

.el-select-dropdown__wrap::-webkit-scrollbar-thumb:hover {
  background: rgba(16, 185, 129, 0.5);
}

/* InputNumber 暗色主题 */
.el-input-number {
  background: rgba(30, 36, 51, 0.95) !important;
}

.el-input-number .el-input__wrapper {
  background: rgba(30, 36, 51, 0.95) !important;
}

.el-input-number__decrease,
.el-input-number__increase {
  background: rgba(16, 185, 129, 0.1) !important;
  color: #10b981 !important;
  border-color: rgba(16, 185, 129, 0.3) !important;
}

.el-input-number__decrease:hover,
.el-input-number__increase:hover {
  background: rgba(16, 185, 129, 0.2) !important;
  color: #34d399 !important;
}

/* Radio Button 暗色主题 */
.el-radio-button__inner {
  background: rgba(30, 36, 51, 0.5) !important;
  border-color: rgba(16, 185, 129, 0.3) !important;
  color: #cbd5e1 !important;
}

.el-radio-button__original-radio:checked + .el-radio-button__inner {
  background: #10b981 !important;
  border-color: #10b981 !important;
  color: white !important;
  box-shadow: -1px 0 0 0 #10b981 !important;
}

.el-radio-button:first-child .el-radio-button__inner {
  border-left-color: rgba(16, 185, 129, 0.3) !important;
}

/* Slider 暗色主题 */
.el-slider__runway {
  background: rgba(148, 163, 184, 0.2) !important;
}

.el-slider__bar {
  background: linear-gradient(90deg, #34d399, #10b981) !important;
}

.el-slider__button {
  border-color: #10b981 !important;
  background: #10b981 !important;
}

.el-slider__button:hover {
  transform: scale(1.2);
}

.el-slider__marks-text {
  color: #94a3b8 !important;
}
</style>
