<template>
  <div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <div style="font-weight:600;">我的地址簿</div>
      <el-button type="primary" @click="openCreate">新增地址</el-button>
    </div>

    <el-table :data="addressList" border empty-text="暂无地址，请先新增" style="width:100%;">
      <el-table-column prop="receiverName" label="收件人" width="120" />
      <el-table-column prop="receiverPhone" label="联系电话" width="150" />
      <el-table-column label="地址" min-width="280">
        <template #default="scope">{{ formatAddressText(scope.row) }}</template>
      </el-table-column>
      <el-table-column label="默认" width="90" align="center">
        <template #default="scope">
          <el-tag v-if="scope.row.isDefault === 1" type="success" size="small">默认</el-tag>
          <el-button v-else link type="primary" @click="markDefault(scope.row.id)">设为默认</el-button>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center">
        <template #default="scope">
          <el-button link type="primary" @click="openEdit(scope.row)">编辑</el-button>
          <el-button link type="danger" @click="remove(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑地址' : '新增地址'" width="560px">
      <el-form :model="addressForm" :rules="rules" ref="formRef" label-width="90px">
        <el-form-item label="收件人" prop="receiverName">
          <el-input v-model="addressForm.receiverName" maxlength="32" placeholder="请输入收件人" />
        </el-form-item>
        <el-form-item label="联系电话" prop="receiverPhone">
          <el-input v-model="addressForm.receiverPhone" maxlength="20" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="省市区" prop="region">
          <div class="region-actions">
            <el-cascader
              v-model="addressForm.region"
              :options="regionOptions"
              :props="{ expandTrigger: 'hover', checkStrictly: false, emitPath: true, value: 'label', label: 'label' }"
              clearable
              filterable
              style="width:100%;"
              placeholder="请选择省/市/区"
            />
            <el-button :loading="locating" @click="fillByCurrentLocation">定位填写当前地址</el-button>
          </div>
        </el-form-item>
        <el-form-item label="详细地址" prop="detail">
          <el-input v-model="addressForm.detail" type="textarea" :rows="3" maxlength="120" show-word-limit placeholder="如：xx小区xx栋xx室 / 校内具体地点" />
        </el-form-item>
        <el-form-item label="默认地址">
          <el-switch v-model="addressForm.isDefault" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { regionData } from 'element-china-area-data'
import { addAddressApi, listAddressApi, removeAddressApi, reverseGeocodeApi, setDefaultAddressApi, updateAddressApi } from '@/api/address'
import { formatAddressText, toAddressPayload } from '@/utils/address'

const emit = defineEmits(['changed'])

const regionOptions = regionData
const addressList = ref([])
const dialogVisible = ref(false)
const saving = ref(false)
const locating = ref(false)
const editingId = ref(null)
const formRef = ref(null)

const addressForm = reactive({
  receiverName: '',
  receiverPhone: '',
  region: [],
  detail: '',
  longitude: null,
  latitude: null,
  isDefault: false
})

const rules = {
  receiverName: [{ required: true, message: '请输入收件人', trigger: 'blur' }],
  receiverPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  region: [{ required: true, message: '请选择省市区', trigger: 'change' }],
  detail: [{ required: true, message: '请输入详细地址', trigger: 'blur' }]
}

const resetForm = () => {
  editingId.value = null
  addressForm.receiverName = ''
  addressForm.receiverPhone = ''
  addressForm.region = []
  addressForm.detail = ''
  addressForm.longitude = null
  addressForm.latitude = null
  addressForm.isDefault = false
}

const loadAddresses = async () => {
  try {
    const res = await listAddressApi()
    addressList.value = res.code === 200 && Array.isArray(res.data) ? res.data : []
  } catch (e) {
    addressList.value = []
  }
}

const openCreate = () => {
  resetForm()
  dialogVisible.value = true
}

const openEdit = (row) => {
  editingId.value = row.id
  addressForm.receiverName = row.receiverName || ''
  addressForm.receiverPhone = row.receiverPhone || row.contactPhone || ''
  addressForm.region = [row.province, row.city, row.district].filter(Boolean)
  addressForm.detail = row.detail || row.detailAddress || ''
  addressForm.longitude = row.longitude != null ? Number(row.longitude) : null
  addressForm.latitude = row.latitude != null ? Number(row.latitude) : null
  addressForm.isDefault = row.isDefault === 1
  dialogVisible.value = true
}

const save = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    const [province, city, district] = addressForm.region
    const payload = toAddressPayload({
      ...addressForm,
      province,
      city,
      district
    })

    saving.value = true
    try {
      const res = editingId.value
        ? await updateAddressApi(editingId.value, payload)
        : await addAddressApi(payload)

      if (res.code === 200) {
        ElMessage.success(editingId.value ? '地址已更新' : '地址已新增')
        dialogVisible.value = false
        await loadAddresses()
        emit('changed', addressList.value)
      } else {
        ElMessage.error(res.message || '保存失败')
      }
    } catch (e) {
      ElMessage.error('保存地址失败')
    } finally {
      saving.value = false
    }
  })
}

const findRegionPath = (province, city, district) => {
  const provinceNode = regionOptions.find(item => item.label === province)
  if (!provinceNode) return []

  const cityList = Array.isArray(provinceNode.children) ? provinceNode.children : []
  let cityNode = cityList.find(item => item.label === city)
  if (!cityNode && city === '市辖区') {
    cityNode = cityList.find(item => item.label === '市辖区') || cityList[0]
  }
  if (!cityNode && cityList.length > 0) {
    cityNode = cityList[0]
  }
  if (!cityNode) return [province]

  const districtList = Array.isArray(cityNode.children) ? cityNode.children : []
  let districtNode = districtList.find(item => item.label === district)
  if (!districtNode && districtList.length > 0) {
    districtNode = districtList[0]
  }

  return districtNode ? [provinceNode.label, cityNode.label, districtNode.label] : [provinceNode.label, cityNode.label]
}

const fillByCurrentLocation = async () => {
  if (!navigator.geolocation) {
    ElMessage.error('当前浏览器不支持定位功能')
    return
  }
  locating.value = true
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const lng = Number(position.coords.longitude)
        const lat = Number(position.coords.latitude)
        const res = await reverseGeocodeApi(lng, lat)
        if (res.code === 200 && res.data) {
          const { province, city, district, detail, longitude, latitude } = res.data
          const regionPath = findRegionPath(province, city, district)
          if (regionPath.length >= 2) {
            addressForm.region = regionPath
          }
          addressForm.detail = detail || addressForm.detail
          addressForm.longitude = longitude != null ? Number(longitude) : lng
          addressForm.latitude = latitude != null ? Number(latitude) : lat
          ElMessage.success('已填充当前定位地址')
        } else {
          ElMessage.error(res.message || '定位解析失败')
        }
      } catch (e) {
        ElMessage.error('定位解析失败')
      } finally {
        locating.value = false
      }
    },
    () => {
      locating.value = false
      ElMessage.error('定位失败，请检查浏览器定位权限')
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  )
}

const remove = (id) => {
  ElMessageBox.confirm('删除后不可恢复，确认删除该地址吗？', '提示', { type: 'warning' })
    .then(async () => {
      const res = await removeAddressApi(id)
      if (res.code === 200) {
        ElMessage.success('地址已删除')
        await loadAddresses()
        emit('changed', addressList.value)
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    })
    .catch(() => {})
}

const markDefault = async (id) => {
  const res = await setDefaultAddressApi(id)
  if (res.code === 200) {
    ElMessage.success('默认地址已更新')
    await loadAddresses()
    emit('changed', addressList.value)
  } else {
    ElMessage.error(res.message || '设置失败')
  }
}

onMounted(loadAddresses)

defineExpose({ loadAddresses })
</script>

<style scoped>
.region-actions {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
}
.region-actions :deep(.el-cascader) {
  flex: 1;
}
</style>
