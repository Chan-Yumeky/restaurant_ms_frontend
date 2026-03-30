<template>
  <div class="page-header">
    <div class="title-block">
      <div class="title-row">
        <h2 class="title">{{ title }}</h2>
        <el-tag v-if="tag" type="warning" size="small" effect="plain" class="title-tag">
          {{ tag }}
        </el-tag>
      </div>
      <p v-if="subtitle" class="subtitle">
        {{ subtitle }}
      </p>
    </div>
    <div class="actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
  tag: {
    type: String,
    default: '',
  },
})
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 12px 4px 8px;
  border-bottom: 1px solid #ebeef5;
}

.title-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.title-tag {
  border-radius: 999px;
}

.subtitle {
  margin: 0;
  font-size: 12px;
  color: #909399;
}

.actions :deep(.el-button + .el-button) {
  margin-left: 8px;
}
</style>

