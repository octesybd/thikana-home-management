export interface KotlinFileEntry {
  path: string;
  pkg: string;
  title: string;
  code: string;
}

export const KOTLIN_PROJECT_FILES: KotlinFileEntry[] = [
  {
    path: 'gradle/libs.versions.toml',
    pkg: 'gradle',
    title: 'Version Catalog (Kotlin 2.0 + Compose + Hilt + Room)',
    code: `[versions]
agp = "8.7.2"
kotlin = "2.0.21"
ksp = "2.0.21-1.0.26"
composeBom = "2024.11.00"
hilt = "2.52"
room = "2.6.1"
datastore = "1.1.1"
navigation = "2.8.4"
coil = "2.7.0"

[libraries]
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-compose-ui = { group = "androidx.compose.ui", name = "ui" }
androidx-compose-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-compose-animation = { group = "androidx.compose.animation", name = "animation" }
androidx-navigation-compose = { group = "androidx.navigation", name = "navigation-compose", version.ref = "navigation" }
hilt-android = { group = "com.google.dagger", name = "hilt-android", version.ref = "hilt" }
hilt-compiler = { group = "com.google.dagger", name = "hilt-android-compiler", version.ref = "hilt" }
room-runtime = { group = "androidx.room", name = "room-runtime", version.ref = "room" }
room-ktx = { group = "androidx.room", name = "room-ktx", version.ref = "room" }
room-compiler = { group = "androidx.room", name = "room-compiler", version.ref = "room" }
datastore-preferences = { group = "androidx.datastore", name = "datastore-preferences", version.ref = "datastore" }
coil-compose = { group = "io.coil-kt", name = "coil-compose", version.ref = "coil" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
hilt = { id = "com.google.dagger.hilt.android", version.ref = "hilt" }
ksp = { id = "com.google.devtools.ksp", version.ref = "ksp" }`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/core/theme/Color.kt',
    pkg: 'core/theme',
    title: 'Design System Colors (Light / Dark / AMOLED)',
    code: `package com.octesy.thikana.core.theme

import androidx.compose.ui.graphics.Color

object ThikanaColors {
    val GoldPrimary = Color(0xFFFCA311)
    val OxfordNavy = Color(0xFF14213D)
    val PureBlack = Color(0xFF000000)
    val Platinum = Color(0xFFE5E5E5)
    val PureWhite = Color(0xFFFFFFFF)

    // Light Surfaces
    val LightCanvas = Color(0xFFF5F5F7)
    val LightCard = PureWhite
    val LightElevated = Platinum

    // Dark & AMOLED Surfaces
    val DarkCanvas = Color(0xFF070A12)
    val DarkCard = OxfordNavy
    val AmoledCanvas = PureBlack
    val AmoledCard = Color(0xFF0C1220)

    // Semantics
    val VerifiedGreen = Color(0xFF16A34A)
    val AlertCoralRed = Color(0xFFDC2626)
    val PendingAmber = GoldPrimary
}`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/core/theme/MotionTokens.kt',
    pkg: 'core/theme',
    title: 'Spring Physics & Motion Tokens',
    code: `package com.octesy.thikana.core.theme

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset

object MotionTokens {
    val StandardEasing = CubicBezierEasing(0.16f, 1f, 0.3f, 1f)

    fun <T> expressiveSpring() = spring<T>(
        dampingRatio = Spring.DampingRatioMediumBouncy,
        stiffness = Spring.StiffnessLow
    )

    val PillSlideDpSpec = spring<Dp>(
        dampingRatio = Spring.DampingRatioMediumBouncy,
        stiffness = Spring.StiffnessLow
    )

    val CardEnterSpec = tween<IntOffset>(
        durationMillis = 320,
        easing = StandardEasing
    )
}`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/core/components/TransitionalBottomNavBar.kt',
    pkg: 'core/components',
    title: 'Transitional Floating Pill Bottom Nav Bar',
    code: `package com.octesy.thikana.core.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.octesy.thikana.core.theme.MotionTokens

data class NavDestination(
    val route: String,
    val label: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector
)

@Composable
fun TransitionalBottomNavBar(
    destinations: List<NavDestination>,
    currentRoute: String,
    onNavigate: (String) -> Unit,
    accentColor: Color,
    modifier: Modifier = Modifier
) {
    val haptic = LocalHapticFeedback.current
    val selectedIndex = destinations.indexOfFirst { it.route == currentRoute }.coerceAtLeast(0)

    BoxWithConstraints(
        modifier = modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        val barWidth = maxWidth
        val tabWidth = (barWidth - 16.dp) / destinations.size
        val pillOffset by animateDpAsState(
            targetValue = tabWidth * selectedIndex,
            animationSpec = MotionTokens.PillSlideDpSpec,
            label = "pillOffset"
        )

        Surface(
            shape = RoundedCornerShape(30.dp),
            color = MaterialTheme.colorScheme.surface.copy(alpha = 0.94f),
            tonalElevation = 8.dp,
            modifier = Modifier
                .fillMaxWidth()
                .height(64.dp)
                .shadow(16.dp, RoundedCornerShape(30.dp))
        ) {
            Box(modifier = Modifier.fillMaxSize().padding(8.dp)) {
                // Sliding fluid pill indicator
                Box(
                    modifier = Modifier
                        .offset(x = pillOffset)
                        .width(tabWidth)
                        .fillMaxHeight()
                        .clip(RoundedCornerShape(22.dp))
                        .background(accentColor)
                )

                Row(
                    modifier = Modifier.fillMaxSize(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    destinations.forEach { dest ->
                        val isSelected = dest.route == currentRoute
                        val iconScale by animateFloatAsState(
                            targetValue = if (isSelected) 1.12f else 1.0f,
                            animationSpec = MotionTokens.expressiveSpring(),
                            label = "iconScale"
                        )
                        val contentColor by animateColorAsState(
                            targetValue = if (isSelected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                            label = "contentColor"
                        )

                        Row(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight()
                                .clip(RoundedCornerShape(22.dp))
                                .clickable(
                                    interactionSource = remember { MutableInteractionSource() },
                                    indication = null
                                ) {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    onNavigate(dest.route)
                                },
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = if (isSelected) dest.selectedIcon else dest.unselectedIcon,
                                contentDescription = dest.label,
                                tint = contentColor,
                                modifier = Modifier
                                    .size(20.dp)
                                    .graphicsLayer {
                                        scaleX = iconScale
                                        scaleY = iconScale
                                    }
                            )
                            AnimatedVisibility(
                                visible = isSelected,
                                enter = fadeIn() + expandHorizontally(),
                                exit = fadeOut() + shrinkHorizontally()
                            ) {
                                Text(
                                    text = dest.label,
                                    color = Color.White,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                    modifier = Modifier.padding(start = 6.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/core/localization/ThikanaStrings.kt',
    pkg: 'core/localization',
    title: 'Dynamic English / বাংলা String Provider',
    code: `package com.octesy.thikana.core.localization

enum class AppLanguage { EN, BN }

data class ThikanaStrings(
    val appName: String,
    val poweredBy: String,
    val greeting: String,
    val allowEntry: String,
    val denyEntry: String,
    val leaveAtGuard: String,
    val payNow: String,
    val sosHoldLabel: String
)

object LocalizationProvider {
    private val en = ThikanaStrings(
        appName = "Thikana",
        poweredBy = "Powered by Octesy",
        greeting = "Assalamu Alaikum",
        allowEntry = "Allow Entry",
        denyEntry = "Deny",
        leaveAtGuard = "Leave at Guard Room",
        payNow = "Pay Now (bKash / Nagad)",
        sosHoldLabel = "Hold SOS (1.5s)"
    )

    private val bn = ThikanaStrings(
        appName = "ঠিকানা",
        poweredBy = "পাওয়ার্ড বাই অক্টেসি",
        greeting = "আসসালামু আলাইকুম",
        allowEntry = "প্রবেশের অনুমতি দিন",
        denyEntry = "বাতিল করুন",
        leaveAtGuard = "গার্ড রুমে রাখুন",
        payNow = "বিল পরিশোধ করুন (বিকাশ / নগদ)",
        sosHoldLabel = "জরুরি এসওএস (চেপে ধরুন)"
    )

    fun get(lang: AppLanguage): ThikanaStrings = if (lang == AppLanguage.BN) bn else en
}`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/data/model/ThikanaEntities.kt',
    pkg: 'data/model',
    title: 'Room Entities & Role Domain Models',
    code: `package com.octesy.thikana.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class UserRole { RESIDENT, COMMITTEE_ADMIN, SECURITY_GUARD }
enum class VisitorStatus { PENDING, ALLOWED, DENIED, GUARD_ROOM }

@Entity(tableName = "gate_visitors")
data class GateVisitorEntity(
    @PrimaryKey val id: String,
    val name: String,
    val phone: String,
    val flatNumber: String,
    val purpose: String,
    val timestamp: String,
    val status: VisitorStatus
)

@Entity(tableName = "monthly_bills")
data class MonthlyBillEntity(
    @PrimaryKey val id: String,
    val flatNumber: String,
    val monthLabel: String,
    val serviceChargeBdt: Int,
    val dieselShareBdt: Int,
    val waterShareBdt: Int,
    val parkingBdt: Int,
    val isPaid: Boolean,
    val paymentMethod: String? = null,
    val transactionId: String? = null
)`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/navigation/ThikanaNavGraph.kt',
    pkg: 'navigation',
    title: 'SharedTransitionLayout NavGraph',
    code: `package com.octesy.thikana.navigation

import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.runtime.Composable
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.octesy.thikana.data.model.UserRole

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun ThikanaNavGraph(
    navController: NavHostController,
    activeRole: UserRole
) {
    val startRoute = when (activeRole) {
        UserRole.RESIDENT -> "resident_home"
        UserRole.COMMITTEE_ADMIN -> "admin_overview"
        UserRole.SECURITY_GUARD -> "guard_entry"
    }

    SharedTransitionLayout {
        NavHost(navController = navController, startDestination = startRoute) {
            composable("resident_home") {
                // ResidentDashboardScreen(sharedTransitionScope = this@SharedTransitionLayout, animatedVisibilityScope = this)
            }
            composable("resident_billing") {
                // BillingScreen(...)
            }
            composable("admin_overview") {
                // AdminFinancialDashboard(...)
            }
            composable("guard_entry") {
                // GuardBanglaEntryScreen(...)
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/feature/splash/SplashScreen.kt',
    pkg: 'feature/splash',
    title: 'Animated Vector Logo Splash & Octesy Reveal',
    code: `package com.octesy.thikana.feature.splash

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.octesy.thikana.core.theme.ThikanaColors
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(onCompleted: () -> Unit) {
    val progress = remember { Animatable(0f) }

    LaunchedEffect(Unit) {
        progress.animateTo(1f, animationSpec = tween(1100, easing = FastOutSlowInEasing))
        delay(800)
        onCompleted()
    }

    Column(
        modifier = Modifier.fillMaxSize().padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Spacer(Modifier.height(24.dp))
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Canvas(modifier = Modifier.size(88.dp)) {
                val roof = Path().apply {
                    moveTo(size.width * 0.2f, size.height * 0.45f)
                    lineTo(size.width * 0.5f, size.height * 0.18f)
                    lineTo(size.width * 0.8f, size.height * 0.45f)
                    lineTo(size.width * 0.8f, size.height * 0.78f)
                    lineTo(size.width * 0.2f, size.height * 0.78f)
                    close()
                }
                drawPath(
                    path = roof,
                    color = ThikanaColors.GoldPrimary.copy(alpha = progress.value),
                    style = Stroke(width = 8f, cap = StrokeCap.Round)
                )
                drawCircle(
                    color = ThikanaColors.GoldPrimary,
                    radius = 8f * progress.value,
                    center = Offset(size.width * 0.5f, size.height * 0.54f)
                )
            }
            Spacer(Modifier.height(16.dp))
            Text("Thikana", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.ExtraBold)
            Text("ঠিকানা · স্মার্ট আবাসন", color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Text(
            text = "Powered by Octesy",
            color = ThikanaColors.GoldPrimary,
            fontWeight = FontWeight.Bold
        )
    }
}`,
  },
  {
    path: 'app/src/main/java/com/octesy/thikana/feature/guard/GuardModeScreen.kt',
    pkg: 'feature/guard',
    title: 'Bangla-First High-Contrast Guard Screen',
    code: `package com.octesy.thikana.feature.guard

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.octesy.thikana.core.theme.ThikanaColors

@Composable
fun GuardModeScreen(
    onNotifyFlat: (flat: String, guestName: String, phone: String) -> Unit
) {
    val flats = remember { listOf("1A","1B","2A","2B","3A","3B","4A","4B","5A","5B","6A","6B") }
    var selectedFlat by remember { mutableStateOf("5A") }
    var guestName by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text("ফ্ল্যাট নম্বর নির্বাচন করুন", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)

        LazyVerticalGrid(
            columns = GridCells.Fixed(4),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.height(180.dp)
        ) {
            items(flats) { flat ->
                val active = flat == selectedFlat
                Button(
                    onClick = { selectedFlat = flat },
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (active) ThikanaColors.GoldPrimary else MaterialTheme.colorScheme.surfaceVariant
                    ),
                    modifier = Modifier.height(54.dp)
                ) {
                    Text(flat, fontWeight = FontWeight.ExtraBold, color = if (active) ThikanaColors.PureBlack else Color.Unspecified)
                }
            }
        }

        OutlinedTextField(
            value = guestName,
            onValueChange = { guestName = it },
            label = { Text("অতিথির নাম") },
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = phone,
            onValueChange = { phone = it },
            label = { Text("মোবাইল নম্বর") },
            modifier = Modifier.fillMaxWidth()
        )

        Button(
            onClick = { onNotifyFlat(selectedFlat, guestName, phone) },
            shape = RoundedCornerShape(18.dp),
            colors = ButtonDefaults.buttonColors(containerColor = ThikanaColors.GoldPrimary),
            modifier = Modifier.fillMaxWidth().height(60.dp)
        ) {
            Text("ফ্ল্যাট $selectedFlat-এ অনুমতি পাঠান", color = ThikanaColors.PureBlack, fontWeight = FontWeight.Bold)
        }
    }
}`,
  },
];
